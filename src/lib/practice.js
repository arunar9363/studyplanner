import { AI_TRACK, DATA_ANALYSIS_TRACK, SOFTWARE_TRACK } from './tracks'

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
}
