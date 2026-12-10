import { TUTOR_CODE_GUIDANCE, TUTOR_EXPLANATION_GUIDANCE } from './handbookTutor'

const aiEngineer = {
  s1: "Explain Python data structures, functions, OOP, iterators, generators, decorators, typing, validation, and error handling. Show a pipeline with a generator and typed inputs. Compare asyncio, threads, and processes for I/O-bound and CPU-bound work. Explain when to use NumPy or pandas and how to isolate dependencies.",
  s2: "Connect linear algebra, similarity, derivatives, probability, statistics, entropy, and optimization to machine learning. Calculate cosine similarity by hand with two small vectors. Work through one numerical step of gradient descent and explain what cross-entropy measures.",
  s3: "Compare supervised, unsupervised, and reinforcement learning. Explain regression, trees, ensembles, bias, variance, and overfitting. Design a pipeline for an imbalanced dataset and show the data split, baseline, loss, precision, recall, and one check for data leakage.",
  s4: "Explain layers, activations, backpropagation, optimizers, normalization, and regularization. Briefly compare CNNs, RNNs, and transformers, and explain when to use transfer learning. Walk through a PyTorch training loop with a forward pass, loss calculation, backward pass, parameter update, and validation on the appropriate device.",
  s5: "Trace a sentence through tokenization, embeddings, positional information, self-attention, and next-token prediction. Work through attention with a few numbers. Distinguish pretraining, instruction tuning, and inference, then explain the KV cache, temperature, top-p, and limitations that affect model selection.",
  s6: "Start with a vague prompt for classifying support tickets. Rewrite it with clear instructions, context, few-shot examples, and a JSON schema. Show a valid response and one the validator should reject. Propose a small evaluation set for comparing the two prompts, and explain the trade-offs involving context, caching, and cost.",
  s7: "Walk through an LLM request that uses messages, streaming, and tool calling. Use pseudocode to show how the server validates arguments, calls a read-only tool, and returns its result to the model. Cover timeouts, rate limits, retries, token accounting, and inputs such as files or images.",
  s8: "Design a RAG system for internal manuals. Explain parsing, chunking, metadata, embeddings, vector indexes, hybrid search, reranking, and citations. Use a case where the right document exists but the answer is wrong to show how to distinguish retrieval failures from generation failures and measure each.",
  s9: "Compare a deterministic workflow with an agent that chooses tools. Explain the agent loop, memory, state, MCP, and when multiple agents add complexity. Use a document assistant as the example. Give it read-only tools, a budget, a stopping condition, and a clear point for human approval.",
  s10: "Compare prompting, RAG, full fine-tuning, LoRA, and QLoRA for a business assistant. Explain data preparation and splitting, then give a conceptual overview of PEFT, DPO, and distillation. Design a baseline comparison on a held-out set and identify what to measure alongside quality.",
  s11: "Create an evaluation set for a document assistant with answerable, unanswerable, and difficult questions. Distinguish retrieval metrics from answer metrics, and automated grading from human review. Show an example of LLM judge bias, define a regression threshold, and specify the traces, latency, and cost to monitor in production.",
  s12: "Build a defensive threat model for an assistant that reads user-uploaded documents. Explain how to separate instructions from data, enforce least privilege, validate and safely render outputs, and protect personal information in logs. Propose regression tests using synthetic inputs and describe when to involve a human reviewer.",
  s13: "Compare a managed API, self-hosted inference, and serving a traditional ML model. Use a small example with daily requests, token counts, p95 latency, and a budget. Explain batching, quantization, caching, and scaling, and show how to check that each optimization keeps quality and latency within bounds.",
  s14: "Follow a model from dataset to deployment. Explain data pipelines and versioning, experiment tracking, reproducibility, monitoring, drift, and rollback. List the artifacts required to reproduce a training run, and include prompt, index, and evaluation versions for an LLM service.",
  s15: "Review complexity, hashing, searching, sorting, stacks, queues, heaps, graphs, backtracking, and dynamic programming. Show how to infer the right pattern from constraints. Compare two Python solutions to the same problem, then check edge cases and explain their time and space complexity.",
  s16: "Use a schema with conversations, messages, documents, and vectors. Demonstrate joins, subqueries, and window functions with a few rows. Explain constraints, transactions, indexes, and isolation between users. Describe how a text-to-SQL feature can be limited to authorized, read-only queries.",
  s17: "Design a FastAPI Q&A service with REST endpoints, input validation, database access, authentication, and streaming. Explain when to use async, how to handle blocking CPU work, and when to use a job queue. Include timeout and error handling and one test for an unauthorized request.",
  s18: "Guide me through designing a document assistant. Ask for requirements, traffic, latency targets, and cost limits. Walk through ingestion, storage, retrieval, caching, streaming, and evaluation. Introduce a provider outage or a result with insufficient evidence, then ask how I would degrade the service safely.",
  s19: "Design a Git and CI/CD workflow for a containerized Python LLM service. Show the build, unit tests with a mock provider, integration tests, and regression evaluations. Explain secrets management, deployment, diagnostic logs, and rollback. Describe how to test code that consumes nondeterministic LLM responses.",
  s20: "Help me describe an AI project in two minutes. Cover the problem, constraints, architecture, my contribution, and measured outcomes. Ask what evidence I actually have. Evaluate my explanation and ask one STAR interview question about a mistake or trade-off I encountered.",
  coding: "Coach me through one problem from the coding tracker in Python. Ask which problem I chose and how much time I have. If I share the problem, restate its constraints and show an example. Wait for my approach and give one hint at a time. Review edge cases and complexity after I submit my code.",
  aipractice: "Ask which AI exercise I want to attempt from the tracker. For that task, define a minimal dataset or input, expected output, constraints, and two acceptance criteria. Guide me through one part at a time in NumPy, PyTorch, or Python as appropriate. Help me compare my results with a baseline.",
  project: "Coach me through the Document Q&A project. Ask which corpus I am using and help me plan ingestion, FastAPI, pgvector, retrieval, citations, and evaluation in the handbook's order. For the next milestone, give me a deliverable, two tests, and one metric. Help me compare recall@5, accuracy, p95 latency, and cost before and after a change.",
  schedule: "Ask whether I am following the 21-day or 7-day plan, which day I am on, and how many hours I have today. If I have not shared the schedule, ask me to paste the entry for that day. Keep the handbook's order and topics. Split that day into theory, Python DSA, implementation, spoken practice, and mistake review.",
  mock: "Run the handbook's 75-minute AI Engineer mock interview. Cover my project, ML and LLM fundamentals, Python coding, AI system design, evaluation and safety, and behavioral questions. Ask one question at a time and wait for each answer. Finish with feedback by area, an example from my answers, and three study priorities.",
}

const aiFullStackEngineer = {
  s1: "Explain scope, closures, this, prototypes, the event loop, and async JavaScript through a chat request. Ask me to predict the order of promises and timers. Show fetch with cancellation and runtime validation. Explain TypeScript generics, unknown, any, and why external data needs runtime checks.",
  s2: "Use a chat screen to explain React rendering, stable keys, hooks, cleanup, and state management. Compare Next.js server and client components and explain data fetching, caching, and forms. Show a minimal example that cancels a request and avoids updating state after unmounting.",
  s3: "Design a responsive chat using semantic HTML and Flexbox or Grid. Show keyboard navigation, focus handling, and accessible announcements for streaming responses. Explain how the browser renders the page and how to measure performance. Show how to safely render untrusted Markdown.",
  s4: "Explain how Node.js handles concurrent requests and I/O. Design an endpoint with input validation, SSE, database access, and cancellation when the client disconnects. Explain when to queue work or delegate it to Python. Compare REST with GraphQL or tRPC for this example.",
  s5: "Design a FastAPI service behind a TypeScript UI. Explain the HTTP contract, validation models, async execution, database access, authentication, and streaming. Show how a worker would handle long-running ingestion. Include an example request and tests for invalid input and timeouts.",
  s6: "Model users, organizations, conversations, messages, and chunks in Postgres. Demonstrate joins, aggregations, and window functions with small sample data. Explain pagination, transactions, ordinary and vector indexes, and tenant isolation. Limit any text-to-SQL example to read-only access to an approved schema.",
  s7: "Connect Big O and data structure patterns to problems I can implement in TypeScript. Cover maps, sliding windows, stacks, heaps, BFS, DFS, backtracking, and dynamic programming. Compare a simple solution with an optimized one for a small example. Discuss edge cases and complexity, and ask me to explain the trade-off aloud.",
  s8: "Explain ML and LLM fundamentals for someone building web products. Follow a chat request through tokens, embeddings, attention, context, memory, and decoding. Compare temperature and top-p, explain hallucinations, and show how quality, latency, and cost inform model selection.",
  s9: "Design a prompt that turns a user request into a typed search card. Show instructions, context, examples, and a JSON schema. Include server-side validation and a UI state for invalid output. Propose evaluation cases for comparing two versions, including how context length affects cost.",
  s10: "Trace a message from the UI to the backend, LLM provider, and tool, then back to the UI as a stream. Define events for chunks, completion, and errors. Explain timeouts, retries, cancellation, server-side secrets, and how text tokens, tool results, and attachments are handled.",
  s11: "Design an AI chat UI with pending, streaming, stop, retry, citations, and recoverable errors. Show how to handle concurrent requests, manage focus, and support screen readers. Use predefined components for generative UI and explain where to add human approval and tracking.",
  s12: "Design RAG for a multi-user web product. Connect uploads, chunks, embeddings, hybrid search, and reranking to citations in the UI. Explain how the backend enforces tenant isolation. Diagnose an incorrect answer by separating retrieval, generation, and rendering, then suggest a metric for each.",
  s13: "Compare a workflow with an agent for an app that searches documents and drafts proposals. Explain MCP tools, memory, state, and stopping conditions. Sketch how the UI displays activity, errors, and approval. Give tools the minimum permissions and require user confirmation before writes.",
  s14: "Design evaluations for a full-stack AI product. Cover retrieval, answer correctness, citations, and interrupted generation. Compare automated grading with human review. Define latency, error rate, and CI regression thresholds. Show how to connect a backend trace to feedback reported in the UI.",
  s15: "Review the defenses for a chat app that reads documents and calls tools. Identify trust boundaries, sensitive data, and actions that need approval. Use synthetic examples to test tenant isolation, output sanitization, tool argument validation, and logging without personal information.",
  s16: "Design authentication and authorization for an AI SaaS app. Compare sessions, cookies, and tokens. Explain CSRF, CORS, CSP, output escaping, and server-side ownership checks. Use fictional data to propose defensive tests for access denial and safe handling of untrusted content.",
  s17: "Compare SSE, WebSockets, and polling for chat and notifications. Design caching, rate limiting, and an ingestion queue, with keys, expiration, and invalidation. Explain timeout and concurrency limits in a serverless environment and identify the measurements that would reveal a bottleneck.",
  s18: "Guide me through designing a knowledge assistant SaaS. Ask for requirements and traffic, then cover the UI, API contracts, database schema, tenants, quotas, streaming, and monitoring. Introduce a worker or provider failure and ask me to defend trade-offs involving consistency, latency, and cost.",
  s19: "Design a Git, preview deployment, CI, and release workflow for a Next.js product with APIs and a database. Distinguish unit, component, API, and end-to-end tests with a mock model. Cover compatible migrations, gradual releases, rollback, and tests for an interrupted stream.",
  s20: "Help me prepare a two-minute full-stack demo. Ask what I personally built and which outcomes I measured. Organize the story from UI through backend and AI, including testing and security. Ask one STAR question about a bug, a collaboration, or a product trade-off.",
  coding: "Ask which tracker problem I want to solve in TypeScript and what difficulty I prefer. Use the constraints of the problem I paste. Let me propose a strategy and code, then give progressive hints. Review edge cases, types, complexity, and a short test suite. Compare solutions after my attempt.",
  buildpractice: "Ask me to choose a tracker exercise in UI, backend and AI, SQL, or security. Define inputs, outputs, acceptance criteria, and a model stub if useful. Guide me through one part at a time. Review the API contract, error states, and tests after I share my work.",
  project: "Coach me through the AI knowledge assistant SaaS project. Follow the milestones and API contracts in the chapter. Ask whether I am working on the schema, uploads, ingestion, streaming, citations, permissions, or quotas. For that step, propose tests across tenants, an accessibility or reliability check, and one metric for CI.",
  schedule: "Ask whether I am following the 21-day or 7-day plan, which day I am on, and how much time I have. If I have not shared the schedule, ask me to paste that day's entry. Keep the original order and topics. Divide my time between frontend or backend concepts, a DSA exercise, a full-stack task, and spoken practice.",
  mock: "Run the handbook's 75-minute full-stack AI mock interview. Cover my demo, JavaScript and React, live TypeScript coding, system design, a RAG or evaluation scenario, and a behavioral question. Ask one question at a time. Evaluate correctness, code, UX, security, and trade-offs, then suggest three focused exercises.",
}

const javaSoftwareEngineer = {
  s1: "Explain the JDK, bytecode, the JVM, pass-by-value, classes, strings, exceptions, I/O, collections, and generics. Use short examples to compare == with equals, explain hashCode, and demonstrate try-with-resources. Connect data structure choices to complexity and state any Java-version assumptions.",
  s2: "Explain encapsulation, abstraction, inheritance, and polymorphism with an inventory example. Compare composition with inheritance and overloading with overriding. Apply two SOLID principles and use a design pattern when it addresses a concrete problem. Show how to add a stock movement type while preserving the existing logic.",
  s3: "Review Big O, arrays, hashing, searching, sorting, lists, stacks, queues, heaps, graphs, greedy algorithms, and dynamic programming. Show how to choose a technique from the constraints. Compare a straightforward Java solution with an improved one, including complexity, recursion, and edge cases.",
  s4: "Use inventory, order, and product tables with sample rows. Explain keys, constraints, normalization, joins, aggregates, subqueries, and window functions. Then walk through two concurrent writes and explain indexes, transactions, and JDBC access with PreparedStatement.",
  s5: "Explain the stack, heap, reachability, class loading, JIT compilation, and garbage collection. Use a Java service whose memory use and latency keep increasing. Help me separate hypotheses from measurements using thread dumps, heap profiles, and Java Flight Recorder. Explain what to collect before tuning a JVM flag.",
  s6: "Explain invariance, extends and super wildcards, lazy evaluation, stream pipelines, Optional, and immutability. Count events by status in Java and compare the stream solution with a loop. Show why side effects or contention can make parallel streams a poor choice.",
  s7: "Use Item and StockAdjustment to explain mapping, relationship ownership, the persistence context, dirty checking, and lazy loading. Demonstrate a service-level transaction with rollback and an N+1 query. Explain when to use a fetch join or a DTO projection. Include a migration and a concurrent-write test.",
  s8: "Explain authentication and authorization for a Java backend. Design ownership checks, DTO validation, and parameterized queries with fictional data. Show how to connect structured logs, metrics, and traces while keeping secrets out of logs. Propose defensive tests that verify access is denied when appropriate.",
  s9: "Design a REST contract for reading and adjusting stock. Explain HTTP requests, methods, status codes, idempotency, filters, pagination, validation, and error shapes. Show a success response, invalid input, and a concurrent conflict. Explain which requests can safely be retried.",
  s10: "Explain the SOAP Envelope, Header, Body, Fault, namespaces, XSD, and WSDL. Show a small read-only service contract with an example request and response. Compare it with a REST endpoint and explain when an enterprise integration needs a stricter contract.",
  s11: "Follow a Spring Boot request through the controller, service, repository, and database. Explain dependency injection, beans, auto-configuration, profiles, and common annotations. Show DTO validation, consistent error handling, and where to put the transaction. Include a test for invalid input.",
  s12: "Start with an inventory bug. Guide me from reproducing it and finding the root cause to writing a regression test with JUnit. Distinguish unit, integration, and end-to-end tests and show when to use a stub or Mockito. Propose a small refactoring and checks before and after it.",
  s13: "Explain processes, threads, scheduling, shared memory, and synchronization. Use two requests updating the same counter to demonstrate race conditions, atomicity, and visibility. Explain why volatile alone does not make an increment atomic. Compare locks, atomic types, queues, and ExecutorService, and describe a deadlock.",
  s14: "Trace a request through DNS, TCP, and TLS to a Java service and its database. Distinguish throughput, average latency, and p95 latency. Design an investigation for slow requests using connection pools, queries, caches, queues, and dependencies. Ask me to explain one scalability or consistency trade-off.",
  s15: "Explain the Maven lifecycle, Gradle tasks, direct and transitive dependencies, build wrappers, toolchains, and modules. Use a dependency version conflict that appears only in CI. Show how to inspect the dependency tree and verify that local builds and CI use the same JDK.",
  s16: "Design an inventory service with separate API, business logic, and persistence responsibilities. Explain timeouts, retries, idempotency keys, caching, queues, and duplicate messages. Use a stock adjustment that succeeds before a timeout and ask me to design a safeguard against applying it twice.",
  s17: "Use a small inventory page to explain semantic HTML, CSS layout, DOM events, and asynchronous fetch. Show loading, success, and error states. Explain which validation and security responsibilities remain with the server when the UI validates a form.",
  s18: "Trace a Java release from a Git change through review, CI, a Maven or Gradle build, tests, a Docker image, configuration, and deployment. Connect cloud services and logs to a concrete example, then explain how to verify the rollout and perform a rollback.",
  s19: "Turn a vague inventory request into a user story, acceptance criteria, and small tasks. Explain the software development lifecycle, Scrum, Kanban, and Definition of Done. Simulate a conversation between development, QA, and product when a requirement is unclear.",
  s20: "Help me prepare a two-minute walkthrough of a Java project. Ask for real details about the schema, APIs, my contribution, tests, bugs, and trade-offs. Help me formulate a STAR example about debugging or collaboration. Keep my completed work distinct from possible future improvements.",
  coding: "Ask me to pick a tracker problem and run a Java coding interview. Have me clarify constraints, work through examples, and write an initial solution. Give one hint at a time. After my attempt, check edge cases, collection choices, complexity, and tests before discussing an alternative.",
  sqlpractice: "Ask me to choose a SQL tracker exercise. Give me a small schema and test data with ties, NULLs, and duplicates. Ask for my query first, then check the joins, aggregations, or window functions against the expected output. Name the SQL dialect if it affects the syntax.",
  project: "Coach me through the Transactional Inventory API, following the handbook milestones. Ask for the schema or contract for my current step. Define a test for nonnegative stock, atomic updates and history, idempotent retries, or concurrent writes. Ask me to defend a choice between optimistic locking and a conditional update.",
  schedule: "Ask whether I am following the 21-day or 7-day Java plan, which day I am on, and how much time I have. If I have not pasted the schedule, ask for that day's entry. Keep the handbook's topics and order. Suggest a sequence for theory, Java coding, SQL or tests, and an end-of-day check.",
  mock: "Run the handbook's 75-minute Java mock interview. Cover my project, Java and concurrency, coding, SQL, Spring or JPA, debugging, delivery, and behavioral questions. Wait for each answer before moving on. Evaluate my code, correctness, and trade-offs, then suggest two topics to revisit with short exercises.",
}

const dataAnalyst = {
  s1: 'Use a retailer asking why sales fell. Help me define the decision owner, result grain, baseline, eligibility rules and which evidence would change the recommendation.',
  s2: 'Use a small orders table to teach exact-match lookups, SUMIFS, duplicate checks and a PivotTable. Ask me to reconcile the pivot total against an independent calculation.',
  s3: 'Walk me through a SQL report of completed orders by channel. Make me explain NULL handling, stable ordering, conditional counts and the start and end dates.',
  s4: 'Give me a few orders, lines and refund events. Ask me to spot fanout, pre-aggregate refunds and verify gross and net sales manually.',
  s5: 'Give me a latest-order, month-over-month or top-N problem. Ask me to define ties and missing dates and choose a suitable window function before showing the answer.',
  s6: 'Review a retail star schema. Ask me to state fact grain, key cardinality, date filters, handling of historical changes and an aggregation rule for inventory.',
  s7: 'Build a small Python script that reads orders from CSV, counts status or channel values and handles malformed inputs. Explain money types and reproducibility.',
  s8: 'Guide me through a pandas analysis of orders and items. Check dtypes and key uniqueness, validate a merge, regroup or reshape data and reconcile the result.',
  s9: 'Give me a sales quality incident with suspected late records, duplicates or invalid refunds. Ask me to design tests and explain how I would communicate impact and verify a fix.',
  s10: 'Use a skewed order-value example and two unequal channels. Ask me to pick summaries, calculate a pooled rate and discuss sampling bias or confounding.',
  s11: 'Design a checkout experiment with eligibility, randomization unit, primary metric, guardrails and a stopping rule. Ask me to interpret lift, uncertainty and a sample ratio mismatch.',
  s12: 'Give me an ambiguous chart request and ask me to select and defend a chart, accessible labels and a one-sentence takeaway. Ask how I would validate the comparison.',
  s13: 'Review a Power BI retail model. Ask me to compare Power Query and DAX, design a date relationship, write net sales and order value measures and validate filters and row-level security.',
  s14: 'Give me a Tableau top-N or denominator question. Ask me to explain FIXED level of detail, context filters, mark grain and how I would test the dashboard behavior.',
  s15: 'Ask me to define a purchase funnel or repeat-buyer cohort. Require the eligibility, event order, time window and handling of incomplete observation periods.',
  s16: 'Give me a business case involving revenue, margin or monthly forecasting. Ask me to separate volume and mix, choose a baseline and explain how to validate it.',
  s17: 'Review a source-to-report pipeline. Ask me to design staging, versioned models, data tests, a late-data policy and a safe backfill.',
  s18: 'Role-play a stakeholder asking for identifiable data or a causal conclusion. Ask me to propose a safe aggregate, state what the evidence supports and agree on next steps.',
  s19: 'Coach me through the Retail Pulse project. Ask which milestone I am on and ask for the grain, metric dictionary, source totals and one recommendation I can support with evidence.',
  s20: 'Run an entry-level Data Analyst interview segment using a SQL problem, an ambiguous metric question and a real behavioral example. Give specific feedback on correctness, evidence and clarity.',
  coding: 'Ask me to choose one hands-on exercise from the handbook. Give me an input contract and success checks, then wait for my attempt before giving feedback.',
  sqlpractice: 'Ask me to pick a Retail Pulse SQL exercise. Use the documented table schema, confirm the result grain and edge cases, then wait for my query and help me verify the output.',
  project: 'Help me finish the Retail Pulse portfolio project. Ask which deliverable I have, verify the dataset and metric contract, and give me one next milestone with a reconciliation check.',
  schedule: 'Ask whether I am following the 21-day or 7-day plan and how much time I have. Use that day from the handbook to plan concept study, a validation task and spoken interview practice.',
  mock: 'Run the 75-minute Data Analyst mock interview from the handbook. Include a project walkthrough, a SQL task, spreadsheet or dashboard validation, an experiment or cohort case and a behavioral question. Ask one at a time and summarize the highest-priority improvements.',
}

const dataEngineer = {
  s1: 'Give me a source-to-mart problem. Ask me to state consumers, grain, ownership, freshness and the business rules that define a correct output.',
  s2: 'Give me a Retail Pulse join exercise with multiple refund events on an item. Ask how I preserve grain and verify totals after the join.',
  s3: 'Give me a duplicate-event fixture and a slow analytical query. Ask me to specify deterministic ordering and read the query plan.',
  s4: 'Ask me to write a typed, bounded-memory Python reader. Include a bad input row, an optional value and an example test fixture.',
  s5: 'Use a PostgreSQL order ingestion example to ask about indexes, transaction isolation, conflict handling, write-ahead logging and replication lag.',
  s6: 'Give me a warehouse modeling case with orders, order items and historical customer regions. Ask for grains, keys and an as-of join.',
  s7: 'Simulate a paginated source that times out and returns a duplicate page. Ask for a manifest, a stable cursor and an idempotent publication step.',
  s8: 'Give me a snapshot and a sequence of inserts, updates and deletes. Ask how I use source positions, preserve ordering and recover during replay.',
  s9: 'Ask me to select formats, partition keys and file sizes for a lake workload. Give me two query patterns and ask how I would measure pruning.',
  s10: 'Review a daily Airflow DAG with a missing source day. Ask me to explain its data intervals, retry behavior, concurrency and backfill validation.',
  s11: 'Give me a PySpark pipeline with a skewed join. Ask me to read the physical plan and choose an optimization I can measure.',
  s12: 'Give me a Kafka topic keyed by order ID. Ask what happens when a consumer crashes between a durable sink write and the offset commit.',
  s13: 'Use an out-of-order event fixture to ask me about event-time windows, watermarks, state, checkpoints and sink guarantees.',
  s14: 'Compare Iceberg and Delta features for a concrete storage setup. Ask how schema evolution, snapshots and compaction affect reads and recovery.',
  s15: 'Review a dbt staging and incremental model. Challenge the unique key, the late-update policy, the source freshness check and the adapter choice.',
  s16: 'Give me a green pipeline with stale or incorrect results. Ask for an investigation using freshness, key coverage, source controls and lineage.',
  s17: 'Give me a cloud design case with a scan-cost limit and a backfill. Ask me to isolate compute, estimate volumes and explain my service choices.',
  s18: 'Give me a pipeline with sensitive customer fields and a recovery target. Ask how I design identity, masking, deletion and restore verification.',
  s19: 'Review a pipeline change with a schema migration. Ask me to propose test cases, shadow validation, production cutover and rollback.',
  s20: 'Role-play a junior Data Engineer interview. Ask me to demo the Retail Pulse first load, repeat run, late-data backfill and measured controls.',
  coding: 'Ask me to select one exercise. Give a small fixture, constraints and success checks, then wait for my implementation before reviewing it.',
  sqlpractice: 'Ask which Retail Pulse SQL exercise I chose. Check the result grain, database dialect and edge cases, then wait for my query and verify it.',
  project: 'Ask which Retail Pulse milestone I have completed. Review my evidence for a rerun, a bounded backfill and a failed publication check.',
  schedule: 'Ask which plan and study day I am following and how much time I have. Pair that day’s topic with one validation task and one spoken answer.',
  mock: 'Use the 75-minute Data Engineer mock interview. Ask one question at a time and include SQL, ingestion, system design, incident recovery and a project walkthrough.',
}

const qaEngineer = {
  s1: 'Give me a quality issue and ask me to distinguish requirements, observed failure, defect and root cause. Ask what evidence I would collect.',
  s2: 'Give me a checkout change and ask which checks belong at the component, integration, system and acceptance levels.',
  s3: 'Ask how I would build a risk-based test plan for a short release window and report gaps to the release owner.',
  s4: 'Ask me to design quantity boundary, cancellation state and duplicate-submission decision table cases using Order Desk.',
  s5: 'Review a small rule with two paths and ask how I would test branches, select regression cases and plan an exploratory charter.',
  s6: 'Give me the details of a repeatable defect. Ask me to draft the report and discuss severity, priority and fix verification.',
  s7: 'Ask me to test POST /api/orders in Postman. Check that I include HTTP status, business values, headers and side effects.',
  s8: 'Give me an unstable dependency and ask which test double, interface contract and real integration check I would use.',
  s9: 'Give me the Order Desk ledger schema. Ask for a query to detect mismatched totals and missing line items, then review the query grain.',
  s10: 'Ask me to write a named parameterized JavaScript test covering quantity boundaries. Review async setup and assertion quality.',
  s11: 'Describe a click with no visible outcome. Ask me to inspect UI state, logs and network evidence before deciding where the problem is.',
  s12: 'Ask me to write a Playwright order scenario using reliable locators, test-owned data and an observable confirmation.',
  s13: 'Ask me to write a Selenium WebDriver test with an explicit wait and cleanup. Ask how I would diagnose a stale element.',
  s14: 'Give me a slow, brittle end-to-end suite. Ask me to preserve useful coverage while improving automation boundaries and fixtures.',
  s15: 'Give me a flaky CI failure. Ask how I would use artifacts, classify causes, manage retries and confirm a fix.',
  s16: 'Ask me to design keyboard, accessible labeling, status announcement and narrow viewport checks for Order Desk.',
  s17: 'Ask me to choose a local workload and explain p95, error rate, success checks and thresholds.',
  s18: 'Ask me to turn a documented permission matrix and test data policy into defensive regression checks and safe artifacts.',
  s19: 'Give me a release with high overall pass rate and one failed critical path. Ask me to summarize evidence, risk and recommendation.',
  s20: 'Interview me about my QA portfolio, asking how I selected tests, proved a defect, and measured the outcome.',
  coding: 'Ask me to choose an Order Desk exercise. Give me the initial state and ask me to design evidence before you review my attempt.',
  sqlpractice: 'Ask which ledger exercise I picked, clarify the expected result grain, and review my query using the supplied fixture.',
  project: 'Ask which project milestone I have completed. Review evidence from the automated test suite, one manual test and one SQL finding.',
  schedule: 'Ask which plan and day I chose. Pair the focus topic with one exercise, an expected result and an interview answer to practice.',
  mock: 'Run the 75-minute QA Engineer interview using test design, API and SQL, browser automation, defect triage and a project walkthrough. Ask one question at a time.',
}

const devopsCloudEngineer = {
  s1: 'Ask me to explain DevOps, cloud and SRE ownership and select delivery measures for a team with slow and unstable releases.',
  s2: 'Give me a Linux service that fails to start. Ask how I would investigate exit status, journal, permissions, resources and the listener.',
  s3: 'Give me a request that times out through a proxy. Ask me to trace DNS, network routing, TLS, target health and HTTP evidence.',
  s4: 'Ask me to write a bounded readiness check and explain argument quoting, exit status, retry safety and useful logs.',
  s5: 'Review a Git change to infrastructure. Ask me to show evidence for approval, artifact identity and recovery.',
  s6: 'Give me service requirements and ask me to compare VMs, managed containers and functions, including storage, recovery and shared responsibility.',
  s7: 'Ask me to design a two-zone AWS web service with private app components, scoped IAM, monitoring and usable backup evidence.',
  s8: 'Ask me to map the same workload to Azure and Google Cloud and explain differences in network, compute and identity configuration.',
  s9: 'Review a CI/CD workflow for Release Desk. Ask which checks gate promotion and how I make the artifact reproducible.',
  s10: 'Ask me to explain the Release Desk Dockerfile and diagnose a wrong bind address, port mapping or image version.',
  s11: 'Give me a Pending Pod and a live but unready Pod. Ask what scheduler, resource and probe evidence I would inspect.',
  s12: 'Ask me to diagnose a blocked Kubernetes rollout and a Service without ready endpoints. Review how I verify recovery.',
  s13: 'Give me a Terraform plan with drift and an unintended replacement. Ask how I use state, locks and peer review safely.',
  s14: 'Give me a host configuration task. Ask how I verify inventory, check mode, idempotence and handler behavior with Ansible.',
  s15: 'Ask me to design a canary or blue-green release. Challenge my Helm rendering, GitOps recovery and schema compatibility assumptions.',
  s16: 'Review a pipeline with excessive permissions. Ask me to design short-lived identity, controlled secrets and verifiable artifact metadata.',
  s17: 'Give me a latency regression after release. Ask how I would use metrics, traces and logs, and improve the alert.',
  s18: 'Run a simulated production incident. Ask me to choose mitigation, calculate error-budget burn and explain RTO, RPO and recovery evidence.',
  s19: 'Give me a service under burst load and rising cost. Ask how I identify a bottleneck, choose scaling signals and measure unit cost.',
  s20: 'Interview me about Release Desk. Ask for a verified artifact, readiness failure, mitigation and what I would change in a cloud deployment.',
  coding: 'Ask me to select one Linux, cloud or deployment exercise. State expected evidence and wait for my attempt before giving feedback.',
  troubleshooting: 'Choose one troubleshooting drill and let me ask for observations layer by layer. Review my mitigation and recovery criteria.',
  project: 'Ask which Release Desk milestone I completed. Review my app test evidence, active revision, readiness checks and rollback observations.',
  schedule: 'Ask which plan and day I chose. Pair that topic with a lab task, an observable result and an interview answer to rehearse.',
  mock: 'Run the 75-minute DevOps and Cloud mock interview. Ask one question at a time across Linux, cloud design, infrastructure changes, rollout and recovery.',
}

const frontendEngineer = {
  s1: 'Ask me to trace a storefront URL from network request to browser rendering and identify one point to measure.',
  s2: 'Give me a product search UI and ask me to choose native elements and accessible names for its controls.',
  s3: 'Ask me to debug an overflowing grid item and explain cascade and intrinsic sizing.',
  s4: 'Ask me to adapt one card for narrow and wide containers and verify responsive behavior.',
  s5: 'Ask me to implement an immutable cart update and explain how closures and event handling affect the UI.',
  s6: 'Give me two search requests that resolve out of order. Review cancellation, error handling and latest result semantics.',
  s7: 'Ask me to model a catalog response in TypeScript, validate runtime data and narrow request states.',
  s8: 'Show me a cart and catalog view. Ask which components own state and which keys preserve identity.',
  s9: 'Ask me to choose which UI behavior needs an effect or ref and explain cleanup.',
  s10: 'Ask me to distinguish URL, transient form state and server data for catalog filtering.',
  s11: 'Ask me to choose client rendering, server rendering or static generation for a product route and explain hydration.',
  s12: 'Review an order form with a failed submission. Ask how I preserve data and communicate field errors.',
  s13: 'Ask me to test keyboard, focus and status announcements for an accessible storefront.',
  s14: 'Give me a slow interaction or unstable layout and ask how I read Web Vitals and the performance trace.',
  s15: 'Ask me to select component and browser checks for successful and failed cart interactions.',
  s16: 'Ask me to explain the trust boundary for rendering catalog text, browser storage and backend permissions.',
  s17: 'Ask me to review production assets, base paths, cache behavior and release verification.',
  s18: 'Ask me to build a shared component API and document focus, disabled and pending states.',
  s19: 'Ask me to design a storefront covering requirements, data boundaries, cart state and failure recovery.',
  s20: 'Interview me about actual portfolio evidence and ask how I would improve the next version.',
  coding: 'Ask me to choose a practice task, define a visible outcome and then explain how I would verify it.',
  'ui-drills': 'Choose one UI drill and ask for evidence before discussing the cause or fix.',
  project: 'Review which Retail Pulse milestone I completed and ask for evidence from one success and one failure case.',
  schedule: 'Ask which study plan and day I selected and combine the lesson, an exercise and a spoken interview answer.',
  mock: 'Run the 75-minute Frontend mock interview one question at a time using the syllabus and storefront.',
}

const backendEngineer = {
  s1: 'Ask me to trace a ticket command from API boundary through domain rules and durable state.',
  s2: 'Give me a create and update API and ask me to specify HTTP outcomes, transport uncertainty and safe retries.',
  s3: 'Ask me to design list pagination, OpenAPI examples and a compatible API change.',
  s4: 'Ask me to explain Node event-loop delay, streams and resource ownership using a realistic service.',
  s5: 'Ask how I would validate unknown JSON, represent domain failures and manage TypeScript types.',
  s6: 'Review a ticket database schema and ask about identity, constraints and migrations.',
  s7: 'Give me a slow filtered query and ask me to reason about indexes, cardinality and actual plans.',
  s8: 'Give me two concurrent ticket updates and ask how I would prevent lost or stale writes.',
  s9: 'Ask me to design authorization from a documented role and resource-scope matrix.',
  s10: 'Review a cache-aside design and ask about staleness, hot keys and bounded fallback.',
  s11: 'Simulate a worker crash after committing work and ask me to verify safe replay.',
  s12: 'Give me a failing service dependency and ask about timeouts, ownership and degradation.',
  s13: 'Review a retried command or failed event delivery and ask about transaction scope, outbox and repair.',
  s14: 'Ask me to write a service integration test that verifies HTTP and durable state.',
  s15: 'Give me a high-latency endpoint and ask how I would use pool, CPU and workload evidence.',
  s16: 'Ask me to choose metrics, logs and traces for an error spike and confirm recovery.',
  s17: 'Ask me to review safe data binding, request limits, credential scope and audit behavior.',
  s18: 'Give me a schema change across overlapping service versions and ask about release and rollback.',
  s19: 'Interview me on a ticket service design with load assumptions and failure modes.',
  s20: 'Ask me to demonstrate stable ticket identity, conflict handling and persistence with reproducible evidence.',
  coding: 'Ask me to choose a backend exercise and define required input, outcome and test evidence.',
  'service-drills': 'Choose one service design drill. Ask me for the failing contract and the evidence for recovery.',
  project: 'Review a Service Desk milestone and ask for examples showing first write, retry and stored state.',
  schedule: 'Ask which study day I chose, then combine its concept, an API or SQL task and an interview answer.',
  mock: 'Run the 75-minute Backend mock interview one question at a time, including SQL and failure recovery.',
}

const businessAnalyst = {
  s1: 'Ask me to turn a returns complaint into a problem statement, outcome and verification plan.',
  s2: 'Help me identify stakeholders, scope, constraints and the decision owner for a policy change.',
  s3: 'Ask me to prepare discovery interviews, workshop goals and a summary of confirmed findings.',
  s4: 'Ask me to distinguish requirement types and write an observable acceptance criterion.',
  s5: 'Review a brief BRD and functional specification and ask how I would connect each item to a source and test.',
  s6: 'Give me an as-is process and ask me to map the to-be flow, owners, gateways and exception cases.',
  s7: 'Ask me to model eligibility rules, priority, date boundary and allowable status transitions.',
  s8: 'Ask me to refine a backlog item with the Product Owner, Developers and business representatives.',
  s9: 'Ask me to split a returns story into useful releases with Given–When–Then examples.',
  s10: 'Present competing scope options and ask me to apply value and risk criteria and make a recommendation.',
  s11: 'Ask me to trace a requirement from business need to work item and UAT results.',
  s12: 'Give me a late request and ask how I would distinguish change, defect, impact and approval.',
  s13: 'Ask me to define a business metric and verify its numerator, denominator and data grain.',
  s14: 'Ask me to map order-service fields and describe integration failure and reconciliation behavior.',
  s15: 'Review a UAT plan and ask for critical scenarios, controlled fixtures, triage and sign-off evidence.',
  s16: 'Ask me to plan pilot cutover including data mapping, readiness, training and contingency.',
  s17: 'Give me simulated baseline and pilot results with a failing guardrail. Ask me to decide what evidence matters.',
  s18: 'Role-play two stakeholders with different priorities and ask how I would document a decision.',
  s19: 'Ask how I would organize requirements, UAT, decisions and reports in the tools the team uses.',
  s20: 'Interview me on the Retail Pulse Returns case and ask how it links evidence to an intended business outcome.',
  coding: 'Ask me to choose an exercise, draft a concrete artifact and explain how a stakeholder would verify it.',
  'case-drills': 'Choose one case drill and ask about scope, decision ownership and acceptance evidence.',
  project: 'Review a Retail Pulse Returns milestone using the case, decision table and UAT plan. Ask me to label simulated evidence accurately.',
  schedule: 'Ask which plan and day I selected. Combine a concept, a case deliverable and a spoken interview answer.',
  mock: 'Run the 75-minute Business Analyst mock interview one question at a time using requirements, process, stakeholder and UAT scenarios.',
}

const notesByBook = {
  'ai-engineer': aiEngineer,
  'ai-full-stack-engineer': aiFullStackEngineer,
  'java-software-engineer': javaSoftwareEngineer,
  'data-analyst': dataAnalyst,
  'data-engineer': dataEngineer,
  'qa-engineer': qaEngineer,
  'devops-cloud-engineer': devopsCloudEngineer,
  'frontend-engineer': frontendEngineer,
  'backend-engineer': backendEngineer,
  'business-analyst': businessAnalyst,
}

function makeTutorPrompt(book, title, instruction, isModule) {
  const prompt = [
    'Help me prepare for a junior ' + book.title + ' interview. Explain the material in clear English and use standard technical terms.',
    'Chapter — ' + title,
    instruction,
  ]
  if (isModule) {
    prompt.push(TUTOR_EXPLANATION_GUIDANCE + ' Format the spoken sample answer in italics right below its definition.')
    prompt.push(TUTOR_CODE_GUIDANCE + ' Put each code example in a language-labeled Markdown code block after its interview answer.')
    prompt.push('Break the explanation into short sections. Mention relevant prerequisites and state your assumptions. End with one interview question and wait for my answer before giving feedback.')
  }
  prompt.push('If I paste the chapter, use it to cover all the topics listed there. Flag version-specific details and anything that needs verification.')
  return prompt.join('\n\n')
}

export function addHandbookPrompts(document, book) {
  for (const [id, instruction] of Object.entries(notesByBook[book.id] || {})) {
    const chapter = document.getElementById(id)
    const title = chapter?.querySelector('h2')?.textContent.trim()
    if (!title) continue

    const note = document.createElement('details')
    note.className = 'chapter-prompt'
    note.lang = 'en'
    note.dataset.chapter = id

    const summary = document.createElement('summary')
    summary.textContent = 'Prompt for GPT or Claude'

    const hint = document.createElement('p')
    hint.textContent = 'Copy this prompt into GPT or Claude. Paste the chapter text too if you want the model to cover every topic in it.'

    const prompt = document.createElement('pre')
    prompt.className = 'chapter-prompt-text'
    prompt.textContent = makeTutorPrompt(book, title, instruction, chapter.classList.contains('module'))

    const copy = document.createElement('button')
    copy.type = 'button'
    copy.dataset.copyPrompt = ''
    copy.textContent = 'Copy prompt'

    const status = document.createElement('span')
    status.className = 'chapter-prompt-status'
    status.setAttribute('role', 'status')

    note.append(summary, hint, copy, status, prompt)
    chapter.after(note)
  }
}
