-- Retail Pulse Data Engineer starter for SQLite and PostgreSQL.
-- Load data-analyst-retail-pulse.sql once into an empty practice database first.
-- Run the entire file in one session with stop-on-error enabled.
-- Change the two window bounds below to backfill specific whole order months.

BEGIN;

CREATE TABLE IF NOT EXISTS de_order_fact (
    order_id BIGINT PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    order_date DATE NOT NULL,
    region TEXT NOT NULL,
    channel TEXT NOT NULL,
    units BIGINT NOT NULL CHECK (units > 0),
    gross_cents BIGINT NOT NULL CHECK (gross_cents >= 0),
    discount_cents BIGINT NOT NULL CHECK (discount_cents >= 0),
    refund_cents BIGINT NOT NULL CHECK (refund_cents >= 0),
    net_cents BIGINT NOT NULL CHECK (
        net_cents = gross_cents - discount_cents - refund_cents AND net_cents >= 0
    )
);

CREATE TABLE IF NOT EXISTS de_monthly_channel (
    report_month TEXT NOT NULL,
    region TEXT NOT NULL,
    channel TEXT NOT NULL,
    order_count BIGINT NOT NULL CHECK (order_count > 0),
    units BIGINT NOT NULL CHECK (units > 0),
    gross_cents BIGINT NOT NULL,
    discount_cents BIGINT NOT NULL,
    refund_cents BIGINT NOT NULL,
    net_cents BIGINT NOT NULL,
    PRIMARY KEY (report_month, region, channel)
);

CREATE TABLE IF NOT EXISTS de_pipeline_runs (
    window_start DATE NOT NULL,
    window_end DATE NOT NULL,
    order_count BIGINT NOT NULL,
    net_cents BIGINT NOT NULL,
    completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TEMP TABLE de_load_scope (
    window_start DATE NOT NULL,
    window_end DATE NOT NULL,
    CHECK (
        window_start < window_end
        AND SUBSTR(CAST(window_start AS TEXT), 9, 2) = '01'
        AND SUBSTR(CAST(window_end AS TEXT), 9, 2) = '01'
    )
);

INSERT INTO de_load_scope VALUES ('2025-11-01', '2026-06-01');

-- Scope is on order date. A refund recorded later still adjusts that order month.
CREATE TEMP TABLE de_line_stage AS
WITH eligible_lines AS (
    SELECT o.order_id, o.customer_id, o.order_date, c.region, o.channel,
           i.order_item_id, i.quantity,
           CAST(ROUND(i.unit_price * 100, 0) AS BIGINT) * i.quantity AS gross_cents,
           CAST(ROUND(i.discount_amount * 100, 0) AS BIGINT) AS discount_cents
    FROM orders AS o
    JOIN customers AS c ON c.customer_id = o.customer_id
    JOIN order_items AS i ON i.order_id = o.order_id
    CROSS JOIN de_load_scope AS scope
    WHERE o.status = 'completed'
      AND o.order_date >= scope.window_start
      AND o.order_date < scope.window_end
), refund_totals AS (
    SELECT r.order_item_id,
           SUM(CAST(ROUND(r.refund_amount * 100, 0) AS BIGINT)) AS refund_cents
    FROM refunds AS r
    JOIN eligible_lines AS i ON i.order_item_id = r.order_item_id
    GROUP BY r.order_item_id
)
SELECT i.*, COALESCE(r.refund_cents, 0) AS refund_cents
FROM eligible_lines AS i
LEFT JOIN refund_totals AS r ON r.order_item_id = i.order_item_id;

CREATE TEMP TABLE de_order_stage AS
SELECT order_id, customer_id, order_date, region, channel, SUM(quantity) AS units,
       SUM(gross_cents) AS gross_cents, SUM(discount_cents) AS discount_cents,
       SUM(refund_cents) AS refund_cents,
       SUM(gross_cents - discount_cents - refund_cents) AS net_cents
FROM de_line_stage
GROUP BY order_id, customer_id, order_date, region, channel;

-- Keep any existing facts and marts intact if scoped validation fails.
CREATE TEMP TABLE de_publish_gate (
    order_keys_match INTEGER NOT NULL CHECK (order_keys_match = 1),
    line_amounts_valid INTEGER NOT NULL CHECK (line_amounts_valid = 1),
    finance_matches INTEGER NOT NULL CHECK (finance_matches = 1)
);

INSERT INTO de_publish_gate
SELECT
    CASE WHEN
        (SELECT COUNT(DISTINCT order_id) FROM de_order_stage)
            = (SELECT COUNT(*) FROM de_order_stage)
        AND NOT EXISTS (
            SELECT o.order_id
            FROM orders AS o
            WHERE o.status = 'completed'
              AND o.order_date >= scope.window_start
              AND o.order_date < scope.window_end
            EXCEPT
            SELECT order_id FROM de_order_stage
        )
        THEN 1 ELSE 0 END,
    CASE WHEN NOT EXISTS (
        SELECT 1 FROM de_line_stage
        WHERE quantity <= 0 OR gross_cents < 0 OR discount_cents < 0
           OR refund_cents < 0 OR discount_cents + refund_cents > gross_cents
    ) THEN 1 ELSE 0 END,
    CASE WHEN NOT EXISTS (
        SELECT 1
        FROM order_finance AS control
        LEFT JOIN de_order_stage AS stage ON stage.order_id = control.order_id
        WHERE control.order_date >= scope.window_start
          AND control.order_date < scope.window_end
          AND (
              stage.order_id IS NULL
              OR stage.net_cents <> CAST(ROUND(control.net_sales * 100, 0) AS BIGINT)
          )
    ) THEN 1 ELSE 0 END
FROM de_load_scope AS scope;

DELETE FROM de_order_fact
WHERE order_date >= (SELECT window_start FROM de_load_scope)
  AND order_date < (SELECT window_end FROM de_load_scope);

INSERT INTO de_order_fact
    (order_id, customer_id, order_date, region, channel, units,
     gross_cents, discount_cents, refund_cents, net_cents)
SELECT order_id, customer_id, order_date, region, channel, units,
       gross_cents, discount_cents, refund_cents, net_cents
FROM de_order_stage;

DELETE FROM de_monthly_channel
WHERE report_month >= (SELECT SUBSTR(CAST(window_start AS TEXT), 1, 7) FROM de_load_scope)
  AND report_month < (SELECT SUBSTR(CAST(window_end AS TEXT), 1, 7) FROM de_load_scope);

INSERT INTO de_monthly_channel
    (report_month, region, channel, order_count, units,
     gross_cents, discount_cents, refund_cents, net_cents)
SELECT SUBSTR(CAST(order_date AS TEXT), 1, 7), region, channel, COUNT(*), SUM(units),
       SUM(gross_cents), SUM(discount_cents), SUM(refund_cents), SUM(net_cents)
FROM de_order_stage
GROUP BY SUBSTR(CAST(order_date AS TEXT), 1, 7), region, channel;

INSERT INTO de_pipeline_runs (window_start, window_end, order_count, net_cents)
SELECT scope.window_start, scope.window_end,
       (SELECT COUNT(*) FROM de_order_stage),
       (SELECT COALESCE(SUM(net_cents), 0) FROM de_order_stage)
FROM de_load_scope AS scope;

DROP TABLE de_publish_gate;
DROP TABLE de_order_stage;
DROP TABLE de_line_stage;
DROP TABLE de_load_scope;

COMMIT;
