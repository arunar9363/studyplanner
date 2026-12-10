import {
  AI_TRACK, BACKEND_TRACK, BUSINESS_ANALYSIS_TRACK, DATA_ANALYSIS_TRACK,
  DATA_ENGINEERING_TRACK, DEVOPS_TRACK, FRONTEND_TRACK, QA_TRACK, SOFTWARE_TRACK,
} from './tracks'

export const practice = {
  [SOFTWARE_TRACK]: {
    'Data structures': [
      {
        question: 'Which data structure visits nodes in discovery order during breadth-first search?',
        options: ['Stack', 'Queue', 'Min-heap', 'Set'],
        answerIndex: 1,
        explanation: 'Breadth-first search uses a FIFO queue so nodes discovered earlier are processed first.',
      },
      {
        question: 'What is the worst-case time complexity of binary search on a sorted array?',
        options: ['O(1)', 'O(n)', 'O(log n)', 'O(n log n)'],
        answerIndex: 2,
        explanation: 'Binary search halves the remaining search interval with each comparison, giving O(log n) time.',
      },
      {
        question: 'What data structure can detect repeated IDs in one pass with expected constant-time membership checks?',
        options: ['Sorted array', 'FIFO queue', 'Linked list', 'Hash set'],
        answerIndex: 3,
        explanation: 'A hash set stores distinct IDs and provides expected O(1) membership checks. Check for each ID before inserting it.',
      },
    ],
    'APIs & databases': [
      {
        question: 'A create-order request times out. What can prevent a retry from creating a duplicate order?',
        options: ['Use the same idempotency key on the retry', 'Generate a new request key on every retry', 'Increase the request timeout', 'Send the retry to a different server'],
        answerIndex: 0,
        explanation: 'Reuse an idempotency key for the same operation. The server can store the completed outcome and return it on retries instead of repeating the write.',
      },
      {
        question: 'Which database feature can enforce one row per email across concurrent inserts?',
        options: ['A client-side form check', 'A UNIQUE constraint on the email column', 'An ORDER BY clause', 'A larger connection pool'],
        answerIndex: 1,
        explanation: 'A UNIQUE constraint enforces email uniqueness in the database, including when two requests insert at the same time.',
      },
      {
        question: 'Why wrap a debit and the matching credit in one database transaction?',
        options: ['To sort both rows by amount', 'To avoid checking balances', 'To make both writes succeed together or roll back together', 'To update the records on different databases automatically'],
        answerIndex: 2,
        explanation: 'A transaction gives the two writes atomicity. If one write fails, the other can be rolled back so the transfer does not apply halfway.',
      },
    ],
    'Testing & delivery': [
      {
        question: 'Which test checks the behavior of an HTTP endpoint and its real test database working together?',
        options: ['A linter', 'A unit test for a pure formatting function', 'A compile-time type check', 'An integration test'],
        answerIndex: 3,
        explanation: 'An integration test checks that multiple components, such as an endpoint and a database, work together as expected.',
      },
      {
        question: 'After fixing a bug that allows an empty name, what is the most direct regression test?',
        options: ['Submit an empty name and assert the validation error', 'Count the files changed by the fix', 'Assert that any non-empty name is accepted', 'Check that the homepage returns 200'],
        answerIndex: 0,
        explanation: 'Reproduce the input that triggered the bug and assert the intended behavior. The test should have failed before the fix.',
      },
      {
        question: 'How can a team undo a bad commit on a shared branch while preserving its commit history?',
        options: ['Delete the remote branch', 'Use git revert to create an inverse commit', 'Use git reset and force-push', 'Rename the branch'],
        answerIndex: 1,
        explanation: 'git revert creates a new commit that undoes the selected changes, preserving the branch history other contributors rely on.',
      },
    ],
  },
  [AI_TRACK]: {
    'Machine learning': [
      {
        question: 'When evaluating a model, which split should be used to fit a feature scaler?',
        options: ['The validation and test splits combined', 'The complete dataset before splitting', 'The training split only', 'The test split only'],
        answerIndex: 2,
        explanation: 'Fit preprocessing on training data, then apply the same transformation to validation and test data. Fitting on held-out data leaks information into training.',
      },
      {
        question: 'Which metric tells you what fraction of the actual positive examples a classifier detects?',
        options: ['Recall', 'Precision', 'Accuracy', 'Specificity'],
        answerIndex: 0,
        explanation: 'Recall is true positives divided by true positives plus false negatives. It measures how many actual positives the classifier found.',
      },
      {
        question: 'What is the main purpose of evaluating on a held-out test set after choosing the model?',
        options: ['To estimate training speed', 'To tune hyperparameters again', 'To increase the size of the training set', 'To estimate how the chosen model generalises to unseen examples'],
        answerIndex: 3,
        explanation: 'A held-out test set estimates performance on examples that were not used to fit or tune the model.',
      },
    ],
    'LLMs & retrieval': [
      {
        question: 'In a retrieval-augmented assistant, what does the retrieval step supply to the language model?',
        options: ['New model weights', 'Relevant source passages', 'An updated tokeniser', 'A guaranteed correct response'],
        answerIndex: 1,
        explanation: 'Retrieval supplies relevant passages as context for the answer. The model still needs to use the evidence correctly.',
      },
      {
        question: 'What does an embedding represent in semantic document search?',
        options: ['A verbatim compressed copy of a document', 'The document’s database ID', 'A numeric vector used to compare meaning with other texts', 'A list of citations generated by an LLM'],
        answerIndex: 2,
        explanation: 'Text embeddings are vectors. Semantic search compares their similarity to retrieve text that may use different words for a related idea.',
      },
      {
        question: 'Why split long documents into passages before indexing them for retrieval?',
        options: ['To retrieve focused context that fits the model’s input budget', 'To guarantee every answer is supported', 'To avoid storing text references', 'To remove the need for evaluation'],
        answerIndex: 0,
        explanation: 'Smaller passages can make retrieval more precise and keep the prompt context manageable. Passage size and overlap are worth testing on real queries.',
      },
    ],
    'Evaluation & deployment': [
      {
        question: 'What is a useful first check when comparing two prompts for the same assistant?',
        options: ['Measure which prompt is shortest', 'Ask each prompt one different question', 'Deploy both before gathering baseline results', 'Run both on the same representative evaluation cases'],
        answerIndex: 3,
        explanation: 'Using the same cases makes the comparison fair. Define correctness criteria and include hard examples before comparing results.',
      },
      {
        question: 'Which metric helps detect that a small share of users wait much longer than usual?',
        options: ['Median latency', '95th-percentile latency', 'Total request count', 'Average response length'],
        answerIndex: 1,
        explanation: '95th-percentile latency is the time at or below which about 95% of requests finish. It helps make slow requests visible.',
      },
      {
        question: 'A new retrieval configuration returns correct citations less often. What should an evaluation record track?',
        options: ['Only the size of the vector index', 'Only the number of generated tokens', 'Whether each cited passage supports the answer', 'Only how many citations the answer includes'],
        answerIndex: 2,
        explanation: 'Check whether each passage supports the claim it cites. The number of citations alone does not tell you whether they provide evidence.',
      },
    ],
  },
  [DATA_ANALYSIS_TRACK]: {
    'SQL and joins': [
      {
        question: 'What should you do before joining multiple refund events to order lines for a sales total?',
        options: ['Use DISTINCT on total sales', 'Aggregate refunds to the order-line key', 'Join only the largest refund', 'Replace missing refunds before joining keys'],
        answerIndex: 1,
        explanation: 'Aggregate refunds to one row per order line. This retains all refund amounts without multiplying the value of an order line.',
      },
      {
        question: 'Which SQL operation keeps individual rows while adding each row’s group average?',
        options: ['GROUP BY', 'UNION', 'A window function', 'LIMIT'],
        answerIndex: 2,
        explanation: 'A window function such as AVG(amount) OVER (PARTITION BY channel) adds the channel mean to every row, without collapsing rows.',
      },
      {
        question: 'Which filter keeps channels with at least ten completed orders after grouping?',
        options: ['HAVING COUNT(*) >= 10', 'WHERE COUNT(*) >= 10', 'ORDER BY COUNT(*)', 'LIMIT 10'],
        answerIndex: 0,
        explanation: 'HAVING filters aggregate groups. Filter to completed orders before grouping if the source also contains canceled orders.',
      },
    ],
    'Cleaning and reconciliation': [
      {
        question: 'What does a pandas merge with validate="many_to_one" check?',
        options: ['No rows are missing', 'Each left key matches at least one row', 'Every row has identical dtypes', 'Right-side merge keys are unique'],
        answerIndex: 3,
        explanation: 'many_to_one requires unique keys on the right side for the selected merge columns. Check unmatched rows separately.',
      },
      {
        question: 'A pivot shows Count instead of Sum for sales. What should you check first?',
        options: ['The workbook filename', 'Whether sales values are stored as text', 'Whether the chart has a legend', 'The row height'],
        answerIndex: 1,
        explanation: 'Correct mixed or text types in the source and refresh the pivot. Verify the value field now uses the intended sum.',
      },
      {
        question: 'What is the best immediate check after a one-to-many join unexpectedly changes revenue?',
        options: ['Compare row counts, line IDs and value totals before and after the join', 'Round the sales total', 'Reorder the columns', 'Remove all rows with duplicates'],
        answerIndex: 0,
        explanation: 'Compare the result at the expected grain. Inspect which IDs repeated and whether those repeated rows represent legitimate observations or join fanout.',
      },
    ],
    'Metrics and experiments': [
      {
        question: 'How should you combine conversion rates for two channels with different session counts?',
        options: ['Take the midpoint', 'Take the higher rate', 'Divide total purchasing sessions by total eligible sessions', 'Add both rates'],
        answerIndex: 2,
        explanation: 'Sum the numerators and denominators separately. An unweighted average assumes the channels contribute equally.',
      },
      {
        question: 'Which quantity describes the size of an experiment’s estimated effect?',
        options: ['Number of reports built', 'Size of the estimated difference with a confidence interval', 'The p-value by itself', 'The dashboard’s chart color'],
        answerIndex: 1,
        explanation: 'Report the estimated effect and its uncertainty. A p-value alone does not show whether the change is large enough to matter.',
      },
      {
        question: 'What is a useful first step when a dashboard’s KPI suddenly drops?',
        options: ['Check freshness, row volume and metric definitions', 'Remove the latest period', 'Declare a business cause immediately', 'Change the y-axis'],
        answerIndex: 0,
        explanation: 'Check whether data collection or definitions changed before investigating real shifts in behavior. Then decompose the KPI by time and segment.',
      },
    ],
  },
  [DATA_ENGINEERING_TRACK]: {
    'SQL and warehouse modeling': [
      {
        question: 'A fact row represents one completed order. What should happen before adding refund totals to the fact?',
        options: ['Join raw refunds to every line in the order', 'Aggregate refunds by line before rolling up the order', 'Choose the largest refund per order', 'Use DISTINCT on the final sale amount'],
        answerIndex: 1,
        explanation: 'Attach one refund total to each line. Then aggregate the lines to the order grain so multiple refund events do not amplify other amounts.',
      },
      {
        question: 'Two source rows have the same business key and update time. What makes a deduplication query deterministic?',
        options: ['Choose any row returned first', 'Sort by the shared business key again', 'Apply a stable tie-breaker such as a source sequence', 'Use a different random seed for every run'],
        answerIndex: 2,
        explanation: 'A stable tie-breaker completes the ordering. A retry should select the same winner for the same input.',
      },
      {
        question: 'Which dimension design lets a report show the customer’s region at the time an order was placed?',
        options: ['SCD Type 2 with validity intervals', 'A current region field overwritten in place', 'A copy of the latest region ordered by country', 'One row for every report refresh'],
        answerIndex: 0,
        explanation: 'Type 2 keeps version history. Join the order timestamp to the version valid on that date using nonoverlapping intervals.',
      },
    ],
    'Reliable pipelines': [
      {
        question: 'When should a batch job advance its input checkpoint?',
        options: ['Immediately after reading the source', 'When the next job is scheduled', 'After writing the first output row', 'After validated output is durable'],
        answerIndex: 3,
        explanation: 'Advance progress after a durable publication. Make writes idempotent so a crash before checkpointing can safely replay the interval.',
      },
      {
        question: 'A refund arrived in April for a March order. The sales mart uses order month. What should you rebuild?',
        options: ['Only the April order partition', 'The affected March order partition and mart groups', 'Every order from the beginning of time', 'The date dimension'],
        answerIndex: 1,
        explanation: 'The reporting contract assigns the refund to the original order month. Replay the impacted March scope and verify other partitions stay unchanged.',
      },
      {
        question: 'A task succeeded but its source data is a day late. Which check catches the problem?',
        options: ['The task exit code', 'The worker CPU usage', 'Source and published data freshness', 'The number of columns in the table'],
        answerIndex: 2,
        explanation: 'A freshness check compares actual delivery or event timestamps with the consumer deadline. A green task may still publish stale inputs.',
      },
    ],
    'Distributed processing and streaming': [
      {
        question: 'What does Kafka ordering guarantee for records?',
        options: ['Order within each partition', 'Total order across all topic partitions', 'Order across every topic for a consumer group', 'Order by event timestamps across every consumer'],
        answerIndex: 0,
        explanation: 'A partition log defines its own offset order. Use consistent message keys to co-locate events for an entity when per-entity ordering is needed.',
      },
      {
        question: 'One Spark task runs much longer because its join key receives half of all input rows. What should you investigate?',
        options: ['The color of the query plan', 'Topic replication settings', 'Source schema field ordering', 'Data skew and physical shuffle partitions'],
        answerIndex: 3,
        explanation: 'A hot key creates uneven partition sizes. Verify this in the Spark UI, then evaluate broadcast for a small side, pre-aggregation or skew handling.',
      },
      {
        question: 'Why does a stateful event-time aggregation use a watermark?',
        options: ['To guarantee all events arrive in timestamp order', 'To bound retained state and determine when some results can be finalized', 'To acknowledge Kafka messages immediately', 'To give every event the processing time'],
        answerIndex: 1,
        explanation: 'The watermark describes tolerated lateness relative to event-time progress. It lets the engine clean up old state and finalize applicable windows.',
      },
    ],
  },
  [QA_TRACK]: {
    'Manual test design': [
      {
        question: 'Which values exercise both quantity boundaries and their immediate neighbors for a valid range of 1 to 5?',
        options: ['1 and 5', '0, 1, 2, 4, 5 and 6', '2 and 4', '0 and 6'],
        answerIndex: 1,
        explanation: 'Test below, on and above each boundary. Cover other input classes, such as missing or noninteger quantities, with separate cases.',
      },
      {
        question: 'Which technique works well for expected outcomes that depend on multiple business conditions?',
        options: ['Decision table testing', 'Branch coverage alone', 'Visual snapshot comparison', 'A fixed browser wait'],
        answerIndex: 0,
        explanation: 'A decision table maps feasible condition combinations to actions and makes missing or contradictory cases visible.',
      },
      {
        question: 'After fixing a defect, what is confirmation testing?',
        options: ['Closing the report when the build finishes', 'Re-running every historic test', 'Re-running the original failure to verify the fix', 'Examining only performance results'],
        answerIndex: 2,
        explanation: 'Confirmation tests the previously failing behavior in the fixed build. Regression tests look for unintended effects of the change.',
      },
    ],
    'API and data validation': [
      {
        question: 'How would you verify a repeated create request did not create a second order?',
        options: ['Check both response times', 'Check the status on the first response only', 'Compare response sizes', 'Compare the order IDs and verify there is one corresponding stored order'],
        answerIndex: 3,
        explanation: 'A stable response identity and a single observed state change establish the replay behavior together.',
      },
      {
        question: 'What should a test assert after an invalid quantity returns HTTP 400?',
        options: ['Only that a response arrived', 'The expected error and the absence of a new order', 'The total of an unrelated order', 'That every later request returns 400'],
        answerIndex: 1,
        explanation: 'Check the public error contract and read the relevant state to verify rejection caused no side effect.',
      },
      {
        question: 'Which join keeps all expected orders while helping detect orders missing line items?',
        options: ['LEFT JOIN from orders to items', 'INNER JOIN from orders to items', 'CROSS JOIN orders and items', 'A JOIN with no key condition'],
        answerIndex: 0,
        explanation: 'A left join preserves unmatched orders. Use the NULL item key to find the missing relationships.',
      },
    ],
    'Automation and CI': [
      {
        question: 'What should a browser check wait for after an asynchronous order action?',
        options: ['A fixed five-second pause', 'A second click', 'The expected confirmation or order state', 'The test worker to restart'],
        answerIndex: 2,
        explanation: 'Wait for an observable result. An auto-retrying assertion checks readiness without guessing the delay.',
      },
      {
        question: 'What does a fresh browser context isolate per test?',
        options: ['The server database', 'Browser state such as cookies and storage', 'All CI worker resources', 'The operating system'],
        answerIndex: 1,
        explanation: 'Browser contexts isolate session state. Backend records need their own fixtures or identifiers.',
      },
      {
        question: 'What evidence helps diagnose a test that fails only in CI?',
        options: ['The test name alone', 'The number of passed tests', 'The screenshot of an unrelated passing run', 'The failing trace, environment and build details, and relevant service logs'],
        answerIndex: 3,
        explanation: 'Use evidence from the failure to locate the first incorrect state and compare behavior with a passing run.',
      },
    ],
  },
  [DEVOPS_TRACK]: {
    'Linux, cloud and networking': [
      {
        question: 'An app responds on loopback but the proxy times out. What should you inspect first?',
        options: ['The proxy target, app bind address and network path', 'The application release notes only', 'The domain registration date', 'The app memory limit before checking the request path'],
        answerIndex: 0,
        explanation: 'Verify the proxy can reach the correct listener, then check routing and allowed traffic. A loopback success proves only local access.',
      },
      {
        question: 'What does a multi-zone deployment typically protect against?',
        options: ['Every software defect', 'Failure of one availability zone within a region', 'Accidental deletion of all database backups', 'An incompatible schema change'],
        answerIndex: 1,
        explanation: 'Distributing resources can tolerate a zonal failure. Validate dependencies and any separate regional recovery strategy.',
      },
      {
        question: 'Which identity should a deployment pipeline normally use?',
        options: ['A shared administrator login', 'A permanently valid key committed to the repo', 'A scoped workload identity with short-lived credentials', 'The same credential used by every app'],
        answerIndex: 2,
        explanation: 'Give a deploy job narrowly scoped permissions in the intended environment, with a configured trust relationship and temporary credentials.',
      },
    ],
    'CI/CD, containers and Kubernetes': [
      {
        question: 'What is the best identifier for promoting the exact same image from staging to production?',
        options: ['The branch name', 'A mutable latest tag', 'The package directory name', 'The verified image digest'],
        answerIndex: 3,
        explanation: 'A digest identifies exact image content. Use readable tags for discovery and record the digest for promotion and recovery.',
      },
      {
        question: 'A Kubernetes Pod is alive but still warming up. Which signal should keep it out of normal Service traffic?',
        options: ['The node name', 'A failed readiness probe', 'A higher memory limit', 'A nonzero replica count'],
        answerIndex: 1,
        explanation: 'Readiness controls traffic eligibility. Liveness can trigger restarts, so use a separate local health condition.',
      },
      {
        question: 'Which Kubernetes objects help confirm whether a Service has ready backing addresses?',
        options: ['EndpointSlices', 'CronJobs', 'PersistentVolumes', 'IngressClasses alone'],
        answerIndex: 0,
        explanation: 'Inspect EndpointSlices alongside selectors and Pod readiness to verify the actual Service backends.',
      },
    ],
    'Infrastructure and reliability': [
      {
        question: 'A Terraform plan unexpectedly replaces a database. What is the next step?',
        options: ['Apply and inspect the history later', 'Remove the state file', 'Review the reason, impact and recovery before approving the plan', 'Turn off state locking'],
        answerIndex: 2,
        explanation: 'An unexpected replacement may destroy or disrupt the resource. Determine the changed attribute, migration needs and data recovery plan before applying.',
      },
      {
        question: 'What does a recovery point objective measure?',
        options: ['Allowed recent data loss', 'Time to build an artifact', 'How long an incident report should be', 'The maximum number of service replicas'],
        answerIndex: 0,
        explanation: 'RPO bounds tolerable data loss. RTO bounds the acceptable time to restore service.',
      },
      {
        question: 'What is an HTTP error-budget burn rate of 10 telling you?',
        options: ['The service has 10 replicas', 'The service is consuming its error budget at 10 times the sustainable rate', 'The median response time is 10 ms', 'The service has a 10 percent availability target'],
        answerIndex: 1,
        explanation: 'Burn rate compares the measured bad-event rate with the rate allowed by the SLO over the measurement window.',
      },
    ],
  },
  [FRONTEND_TRACK]: {
    'Browser and React': [
      {
        question: 'What key should a React product row use when products can reorder?',
        options: ['The product ID', 'Its index in the filtered results', 'A random value every render', 'The route name'],
        answerIndex: 0,
        explanation: 'A stable product ID preserves the relationship between component state and the underlying product.',
      },
      {
        question: 'What should you check after fetch returns an HTTP 404 response?',
        options: ['Assume fetch rejected', 'Check response.ok or the HTTP status', 'Retry forever', 'Treat it as an empty result'],
        answerIndex: 1,
        explanation: 'Fetch can resolve with a non-success HTTP response. Check its status before using the body as valid results.',
      },
      {
        question: 'Which browser control should trigger an Add to cart action?',
        options: ['A div with a click handler', 'An image with tooltip text', 'A native button', 'A link without href'],
        answerIndex: 2,
        explanation: 'A button exposes its action semantics and supplies keyboard activation. Give it a descriptive accessible name.',
      },
    ],
  },
  [BACKEND_TRACK]: {
    'APIs and reliable persistence': [
      {
        question: 'What makes ticket creation safe to retry after a timeout?',
        options: ['Use a stable request key and commit its result with the ticket', 'Always create another ticket', 'Wait for the client to change the title', 'Skip writing the original ticket'],
        answerIndex: 0,
        explanation: 'Saving request identity and the associated ticket in one transaction gives subsequent retries a durable result.',
      },
      {
        question: 'How does an expected version protect a write?',
        options: ['It deletes duplicates', 'The update can proceed only when the stored version matches', 'It caches results forever', 'It changes the database isolation for all other clients'],
        answerIndex: 1,
        explanation: 'Include the version in the write predicate and return a conflict when it no longer matches.',
      },
      {
        question: 'Why return the last observed unique ID in an ID-ordered cursor?',
        options: ['It authorizes the user', 'It provides a random page', 'It tells the next query where to resume', 'It takes the database offline during pagination'],
        answerIndex: 2,
        explanation: 'Use a stable sort and query records after the previous boundary. Document what happens if the underlying data changes.',
      },
    ],
  },
  [BUSINESS_ANALYSIS_TRACK]: {
    'Requirements and UAT': [
      {
        question: 'Which acceptance criterion is easiest to verify?',
        options: ['The returns screen should be fast', 'A complete eligible standard request becomes Approved', 'The screen should look modern', 'Reviewers should enjoy the workflow'],
        answerIndex: 1,
        explanation: 'The eligibility and condition define the scenario, while Approved is an observable result.',
      },
      {
        question: 'What does a requirements traceability matrix connect?',
        options: ['The business need, requirement and acceptance evidence', 'Only task estimates and developer names', 'Screen colors and icons', 'Only meetings and their calendars'],
        answerIndex: 0,
        explanation: 'Traceability lets stakeholders see why a requirement exists and where it is implemented and verified.',
      },
      {
        question: 'Who records business acceptance for UAT?',
        options: ['Any engineer on the project', 'The last test participant', 'The accountable business owner or nominated acceptance authority', 'An automation tool'],
        answerIndex: 2,
        explanation: 'The designated business authority makes the acceptance decision using test evidence, scope and known risks.',
      },
    ],
  },
}
