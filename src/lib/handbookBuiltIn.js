import { TUTOR_CODE_EXAMPLE_META } from './handbookTutor.js'

const loadAiEngineer = () => import('./handbook-ai-engineer.json', { with: { type: 'json' } })
const contentLoaders = new Map([
  ['AI Engineer', loadAiEngineer],
  ['AI Full Stack Engineer', async () => {
    const [{ default: fullStack }, { default: aiEngineer }] = await Promise.all([
      import('./handbook-ai-full-stack-engineer.json', { with: { type: 'json' } }),
      loadAiEngineer(),
    ])
    return {
      default: {
        ...fullStack,
        s5: aiEngineer.s17,
        s6: aiEngineer.s16,
        s7: aiEngineer.s15,
        s9: aiEngineer.s6,
        s10: aiEngineer.s7,
        s12: aiEngineer.s8,
        s13: aiEngineer.s9,
        s14: aiEngineer.s11,
        s15: aiEngineer.s12,
        s20: aiEngineer.s20,
      },
    }
  }],
  ['Java Software Engineer', () => import('./handbook-java-software-engineer.json', { with: { type: 'json' } })],
  ['Data Analyst', () => import('./handbook-data-analyst.json', { with: { type: 'json' } })],
  ['Data Engineer', () => import('./handbook-data-engineer.json', { with: { type: 'json' } })],
  ['QA Engineer', () => import('./handbook-qa-engineer.json', { with: { type: 'json' } })],
  ['DevOps / Cloud Engineer', () => import('./handbook-devops-cloud-engineer.json', { with: { type: 'json' } })],
  ['Frontend Engineer', () => import('./handbook-frontend-engineer.json', { with: { type: 'json' } })],
  ['Backend Engineer', () => import('./handbook-backend-engineer.json', { with: { type: 'json' } })],
  ['Business Analyst', () => import('./handbook-business-analyst.json', { with: { type: 'json' } })],
])

export async function loadHandbookContent(book) {
  const module = await contentLoaders.get(book)?.()
  return module?.default ?? null
}

const javascriptAnswers = new Map([
  ['Explain the event loop and microtask queue.', [
    '*JavaScript runs synchronous code on the call stack. After the current task finishes and the stack clears, the event loop drains the microtask queue before running the next task. Promise reactions are microtasks, while a timer callback runs in a later task.*',
    '',
    '```javascript',
    'console.log("start")',
    'setTimeout(() => console.log("timer"), 0)',
    'Promise.resolve().then(() => console.log("promise"))',
    'console.log("end")',
    '```',
    '',
    'The output is `start`, `end`, `promise`, then `timer`.',
  ].join('\n')],
  ['What is a closure? Give a practical example.', [
    '*A closure is a function together with access to the variables in the lexical scope where it was created. A returned function can keep using those variables after its outer function returns.*',
    '',
    '```javascript',
    'function createCounter() {',
    '  let count = 0',
    '  return () => ++count',
    '}',
    '',
    'const next = createCounter()',
    'console.log(next(), next())',
    '```',
    '',
    'This prints `1 2`. Each counter keeps its own private `count`.',
  ].join('\n')],
  ['What is the difference between unknown and any?', [
    '*Both can hold a value of any type. With `unknown`, TypeScript requires me to narrow the type before using it. `any` lets operations pass type checking even when they may fail at runtime.*',
    '',
    '```typescript',
    'function normalizeName(value: unknown): string {',
    '  return typeof value === "string" ? value.trim() : ""',
    '}',
    '```',
    '',
    'Use `unknown` for input whose shape has not been verified yet.',
  ].join('\n')],
  ['How do you cancel an in-flight fetch request?', [
    '*I create an `AbortController`, pass its signal to `fetch`, and call `abort()` when the request is no longer needed. I handle the resulting `AbortError` as an expected cancellation.*',
    '',
    '```javascript',
    'const controller = new AbortController()',
    'const request = fetch("/api/search?q=javascript", {',
    '  signal: controller.signal,',
    '}).catch((error) => {',
    '  if (error.name !== "AbortError") throw error',
    '})',
    '',
    'controller.abort()',
    'await request',
    '```',
    '',
    'In a search UI, cancel the previous request when the user starts a new search.',
  ].join('\n')],
  ['Why do you need Zod if you already have TypeScript?', [
    '*TypeScript checks types at compile time. Zod validates actual values at runtime, which matters for API responses, form data, and other input that can differ from its declared type.*',
    '',
    '```typescript',
    'import { z } from "zod"',
    '',
    'const User = z.object({ name: z.string() })',
    'const result = User.safeParse({ name: 42 })',
    'console.log(result.success)',
    '```',
    '',
    'This prints `false`. On success, `result.data` has the type inferred from the schema.',
  ].join('\n')],
  ['Explain Promise.all vs Promise.allSettled.', [
    '*I use `Promise.all` when I need every operation to succeed. If an input rejects, the combined promise rejects without cancelling the other operations. I use `Promise.allSettled` when I want every individual success or failure, even if some operations reject.*',
    '',
    '```javascript',
    'const results = await Promise.allSettled([',
    '  Promise.resolve("profile loaded"),',
    '  Promise.reject(new Error("activity unavailable")),',
    '])',
    'console.log(results.map(({ status }) => status))',
    '```',
    '',
    'This prints `["fulfilled", "rejected"]` in the original input order.',
  ].join('\n')],
])

const javascriptExplanations = new Map([
  ['JS fundamentals', [
    'Scope determines where a binding is visible. `let` and `const` are block-scoped and cannot be read before initialization. `var` is function-scoped and initially reads as `undefined` before its assignment. A `const` binding can still refer to a mutable object. `===` compares without type coercion. A closure keeps access to its lexical scope. A regular function gets `this` from its call site, while an arrow function uses the surrounding `this`. Classes use prototypes for shared methods.',
    'I use block-scoped declarations and strict equality by default. For a closure, I can return a function that keeps access to variables from the scope where it was created.',
    'javascript',
    'function createCounter() {\n  let count = 0\n  return () => ++count\n}\n\nconst next = createCounter()\nconsole.log(next(), next())',
    'The returned function retains `count` and prints `1 2` on the two calls.',
  ]],
  ['Asynchronous JS', [
    'The event loop runs tasks such as timer callbacks and drains queued microtasks after the current task finishes. Promise reactions are microtasks. An `async` function returns a promise, and `await` pauses that function while other work can continue. `Promise.all` requires every input to fulfill, `allSettled` collects every outcome, and `race` follows the first input to settle. An `AbortSignal` can cancel operations that accept it.',
    'In a browser, synchronous code runs first, promise callbacks run when the current stack clears, and timer callbacks run in later tasks.',
    'javascript',
    'console.log("start")\nsetTimeout(() => console.log("timer"), 0)\nPromise.resolve().then(() => console.log("promise"))\nconsole.log("end")',
    'The output is `start`, `end`, `promise`, then `timer`.',
  ]],
  ['Modern syntax', [
    'Destructuring extracts named values. Spread makes a shallow copy or passes values onward, and rest collects the remaining values. `?.` stops on a nullish receiver and `??` defaults only for `null` or `undefined`. ECMAScript modules use `import` and `export`, while CommonJS uses `require` and `module.exports`. Array methods such as `map`, `filter`, `find`, `some`, and `reduce` express different kinds of transformations, queries, and aggregation.',
    'I use array transformations and shallow copies to derive new state. For nested changes, I copy each object along the path I update.',
    'javascript',
    'const user = { name: "Asha", preferences: { theme: "light" } }\nconst updated = {\n  ...user,\n  preferences: { ...user.preferences, theme: "dark" },\n}',
    'The updated user gets a new preferences object, and the original theme stays `light`.',
  ]],
  ['Streams and fetch', [
    '`fetch` returns a `Response` with headers and, when available, a readable body. Response chunks can arrive before the download finishes. A streaming text decoder handles UTF-8 characters split across chunks. HTTP errors such as 404 still produce a response, so check `response.ok` before reading it.',
    'For a streaming chat UI, I read the body incrementally and decode text across chunk boundaries. If the service sends framed events, I also buffer incomplete events between chunks.',
    'javascript',
    'async function streamText(url, onText, signal) {\n  const response = await fetch(url, { signal })\n  if (!response.ok || !response.body) throw new Error("Stream unavailable")\n\n  const textStream = response.body.pipeThrough(new TextDecoderStream())\n  for await (const chunk of textStream) onText(chunk)\n}',
    'The callback receives decoded text as it arrives, and the caller can pass a signal to cancel the request.',
  ]],
  ['TypeScript', [
    'TypeScript checks program shapes before runtime. Interfaces describe object contracts; type aliases can also name unions and other types. Narrowing uses checks such as a discriminant or `typeof` to refine a type. Generics preserve relationships between types. `Partial`, `Pick`, `Omit`, and `Record` express common type transformations. `unknown` requires verification before use, while `any` opts out of checking.',
    'I use a discriminated union for message states so TypeScript can tell which fields are available in each branch.',
    'typescript',
    'type Message = { kind: "text"; content: string } | { kind: "error"; code: number }\n\nfunction label(message: Message): string {\n  return message.kind === "text" ? message.content : String(message.code)\n}',
    'Checking `kind` narrows the union so either `content` or `code` can be used safely.',
  ]],
  ['Runtime validation', [
    'Runtime validation checks whether an actual value follows a schema. TypeScript types are erased, so a declared type cannot verify an API payload or a model response. A Zod schema can validate the input and also provide the TypeScript type for valid data.',
    'I treat external values as untrusted, validate them at the application boundary, and use the inferred type after validation succeeds.',
    'typescript',
    'import { z } from "zod"\n\nconst User = z.object({ name: z.string() })\ntype User = z.infer<typeof User>\nconst result = User.safeParse({ name: 42 })\nconsole.log(result.success)',
    'This prints `false`. A successful parse would give `result.data` the inferred `User` type.',
  ]],
  ['Common pitfalls', [
    'Binary floating-point values can round decimal amounts. Shared object references can make a mutation visible in another part of the program. Rejected promises need error handling, and listeners and timers can keep running after their owning feature is removed.',
    'I use integer minor units for exact currency arithmetic where possible, copy shared state before changing it, handle asynchronous failures, and clean up timers or listeners when their owner goes away.',
    'javascript',
    'function startPolling(refresh) {\n  const timer = setInterval(refresh, 1000)\n  return () => clearInterval(timer)\n}',
    'Calling the returned cleanup function stops the interval.',
  ]],
])

function getJavaScriptReply({ topics, questions }, action) {
  if (action === 'answers' && questions.length === javascriptAnswers.size && questions.every((question) => javascriptAnswers.has(question))) {
    return questions.map((question, index) => `## ${index + 1}. ${question}\n\n${javascriptAnswers.get(question)}`).join('\n\n')
  }
  if (action === 'explain') {
    const titles = topics.map((topic) => topic.split(' — ')[0])
    if (titles.length !== javascriptExplanations.size || !titles.every((title) => javascriptExplanations.has(title))) return null
    return titles.map((title) => {
      const [definition, interviewAnswer, language, code, note] = javascriptExplanations.get(title)
      const example = ['```' + language, code, '```'].join('\n')
      return [`## ${title}`, '**Definition**', definition, '**For interviews**', `*${interviewAnswer}*`, '**Code example**', example, note].join('\n\n')
    }).join('\n\n')
  }
  return null
}

function markdownHeading(value) {
  return value.replace(/[\\`*_[\]<>]/g, '\\$&')
}

function formatCodeExample(example, reference) {
  const code = (example.code || reference)?.trimEnd()
  if (!code?.trim()) return []
  const fence = '`'.repeat(Math.max(3, ...Array.from(code.matchAll(/`{3,}/g), ([ticks]) => ticks.length + 1)))
  return ['**Code example**', `${fence}${example.language} ${TUTOR_CODE_EXAMPLE_META}\n${code}\n${fence}`, ...(example.note ? [example.note] : [])]
}

export function formatBuiltInHandbookReply(chapter, action, handbookContent) {
  const { book, title, topics, questions, reference } = chapter
  if (book === 'AI Full Stack Engineer') {
    const javascriptReply = getJavaScriptReply(chapter, action)
    if (javascriptReply) return javascriptReply
  }

  const chapterNumber = /^([0-9]{2})\s*·/.exec(title)?.[1]
  const content = handbookContent?.['s' + Number(chapterNumber)]
  if (!content) return null
  if (action === 'answers') {
    if (!questions.every((question) => Object.hasOwn(content.answers, question))) return null
    return questions.map((question, index) => `## ${index + 1}. ${markdownHeading(question)}\n\n${content.answers[question]}`).join('\n\n')
  }
  if (action !== 'explain') return null

  const titles = topics.map((topic) => topic.split(' — ')[0])
  if (!titles.every((name) => Object.hasOwn(content.topics, name))) return null
  return titles.map((name) => {
    const [definition, interviewAnswer] = content.topics[name]
    const parts = [`## ${markdownHeading(name)}`, '**Definition**', definition, '**For interviews**', `*${interviewAnswer}*`]
    if (content.example?.topic === name) parts.push(...formatCodeExample(content.example, reference))
    return parts.join('\n\n')
  }).join('\n\n')
}

export async function getBuiltInHandbookReply(chapter, action) {
  const content = await loadHandbookContent(chapter.book)
  return formatBuiltInHandbookReply(chapter, action, content)
}
