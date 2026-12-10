-- Order Desk QA ledger exercise. Load into a fresh PostgreSQL or SQLite database.
-- Synthetic records include intentional discrepancies for SQL investigation.

BEGIN;

CREATE TABLE qa_orders (
    order_id INTEGER PRIMARY KEY,
    ordered_at VARCHAR(20) NOT NULL,
    channel VARCHAR(12) NOT NULL,
    status VARCHAR(12) NOT NULL,
    total_cents INTEGER NOT NULL,
    note VARCHAR(100)
);

CREATE TABLE qa_order_items (
    item_id INTEGER PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES qa_orders(order_id),
    quantity INTEGER NOT NULL,
    unit_price_cents INTEGER NOT NULL
);

CREATE TABLE qa_requests (
    request_id INTEGER PRIMARY KEY,
    submission_key VARCHAR(30) NOT NULL,
    quantity INTEGER,
    response_status INTEGER NOT NULL,
    order_id INTEGER REFERENCES qa_orders(order_id),
    requested_at VARCHAR(20) NOT NULL
);

CREATE TABLE qa_order_events (
    event_id INTEGER PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES qa_orders(order_id),
    event_type VARCHAR(15) NOT NULL,
    occurred_at VARCHAR(20) NOT NULL
);

INSERT INTO qa_orders VALUES
    (101, '2026-03-01T08:00:00Z', 'web', 'placed', 1250, NULL),
    (102, '2026-03-01T09:00:00Z', 'web', 'canceled', 2500, 'Customer changed quantity'),
    (103, '2026-03-01T10:00:00Z', 'mobile', 'placed', 6250, NULL),
    (104, '2026-03-02T08:00:00Z', 'mobile', 'canceled', 1250, NULL),
    (105, '2026-03-02T09:00:00Z', 'web', 'placed', 2500, NULL),
    (106, '2026-03-02T10:00:00Z', 'web', 'placed', 1250, NULL);

INSERT INTO qa_order_items VALUES
    (1, 101, 1, 1250),
    (2, 102, 2, 1250),
    (3, 103, 2, 1250),
    (4, 103, 3, 1250),
    (5, 104, 1, 1250),
    (6, 105, 1, 1250);

INSERT INTO qa_requests VALUES
    (1, 'web-101', 1, 201, 101, '2026-03-01T08:00:00Z'),
    (2, 'web-102', 2, 201, 102, '2026-03-01T09:00:00Z'),
    (3, 'web-102', 2, 200, 102, '2026-03-01T09:00:02Z'),
    (4, 'web-102', 3, 409, NULL, '2026-03-01T09:00:03Z'),
    (5, 'mobile-103', 5, 201, 103, '2026-03-01T10:00:00Z'),
    (6, 'mobile-104', 1, 201, 104, '2026-03-02T08:00:00Z'),
    (7, 'web-105', 1, 201, 105, '2026-03-02T09:00:00Z'),
    (8, 'web-106', 1, 201, 106, '2026-03-02T10:00:00Z'),
    (9, 'invalid-1', 0, 400, NULL, '2026-03-02T11:00:00Z'),
    (10, 'invalid-2', NULL, 400, NULL, '2026-03-02T12:00:00Z');

INSERT INTO qa_order_events VALUES
    (1, 101, 'placed', '2026-03-01T08:00:00Z'),
    (2, 102, 'placed', '2026-03-01T09:00:00Z'),
    (3, 102, 'canceled', '2026-03-01T09:30:00Z'),
    (4, 102, 'canceled', '2026-03-01T09:30:01Z'),
    (5, 103, 'placed', '2026-03-01T10:00:00Z'),
    (6, 104, 'placed', '2026-03-02T08:00:00Z'),
    (7, 105, 'placed', '2026-03-02T09:00:00Z'),
    (8, 106, 'placed', '2026-03-02T10:00:00Z');

COMMIT;
