# Retail Pulse Returns Improvement

This is a synthetic portfolio case. The figures are practice assumptions, and the acceptance scenarios are planned checks.

## Business problem and outcome

Customers currently email requests and ask support for status updates. Agents inspect policies and order records manually. Customers often receive unclear next steps when evidence is missing.

Assume a baseline of 18 return-status inquiries per 100 initiated returns in one month. The proposed target is 12 or fewer after a pilot under comparable conditions. Count each return once in the denominator and every qualifying status inquiry in the numerator. Report request completion and incorrect approval rates alongside that measure.

## Scope and decision rights

- Include structured submission, eligibility, damaged-item review and customer status.
- Exclude refund payment execution, exchanges, historical closed case migration and policy changes to the return window.
- The returns policy owner approves eligibility rules. The product owner orders delivery work. Customer support owns the review queue. Finance confirms refund-related exclusions. QA coordinates evidence with support and business UAT participants.
- Assume order status, payment status, delivered date and remaining returnable quantity are available from the order service. Confirm this contract before delivery.

## Current and future process

**As-is.** Customer emails support → agent reads the email → agent looks up order and policy → agent requests missing information or sends a decision → customer asks for status if uncertain.

**To-be.** Customer submits a structured request → service returns an existing case for a valid replay or validates a new request → an ineligible line is rejected with a reason → an eligible standard line is approved → a damaged line enters reviewer queue → customer sees the current status and next action.

## Business rules

1. A complete request includes an authenticated customer context, order-line reference, positive whole quantity, condition and submission key. A new request with missing or invalid supplied details needs correction before a case is created.
2. A matching replay for the same customer and submission key returns the same case ID and current state. A different payload under the same key returns a conflict and preserves the existing case.
3. An eligible line belongs to the customer, is paid and completed, has a delivery date, and has enough remaining returnable units. Evaluate the request date and delivery date in UTC. Day 0 through day 30 are eligible, including day 30. Negative age and day 31 onward are ineligible.
4. A complete eligible standard return is approved. A complete eligible damaged-item return waits in Under review. A policy rejection gives a reason appropriate to the customer without exposing another customer's record.
5. A reviewer can approve or reject an Under review case and records a reason. Approved and Rejected are terminal for this release. Replayed submission or repeated status reads do not create another case or repeat the decision.

## Requirements and acceptance mapping

| ID | Requirement | Acceptance scenarios |
| --- | --- | --- |
| BR-01 | Reduce status inquiries while maintaining correct return decisions. | Status inquiry rate and incorrect approval guardrail |
| FR-01 | Require a complete, valid request payload before creating a case. | UAT-03, UAT-04 |
| FR-02 | Validate customer scope, payment and order state, quantity and the date window. | UAT-02, UAT-05, UAT-06, UAT-07, UAT-08 |
| FR-03 | Approve an eligible standard request. | UAT-01, UAT-05 |
| FR-04 | Route eligible damaged requests to review and record reviewer decisions. | UAT-09, UAT-10, UAT-11 |
| FR-05 | Provide current status and next action to the customer for their case. | UAT-01, UAT-09, UAT-10, UAT-12 |
| FR-06 | Return the same case for matching replays and reject conflicting key reuse. | UAT-13, UAT-14 |
| NFR-01 | During the pilot, aim for p95 response time under two seconds for status reads in the agreed representative test workload. | Performance evidence to collect before acceptance |
| TR-01 | Train pilot agents and reconcile in-scope open legacy cases before retiring the old queue. | Training attendance and a sampled walkthrough of imported open cases |

## UAT and go-live

Use synthetic customers and order lines, a defined fixture date, and the recorded build version. Run the supplied UAT matrix with a business representative. Capture result, evidence or issue ID, owner and resolution. The policy owner signs off after critical eligibility, customer scope and replay cases pass or have a formally accepted mitigation. Record readiness for training, queue ownership and rollback to the prior workflow.

At the post-release review, compare like-for-like return populations, time windows and operational conditions. Investigate improvements alongside missed eligibility decisions and workload changes. Document the decision to continue, refine or pause the pilot.
