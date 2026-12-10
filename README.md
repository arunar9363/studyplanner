# StudyDesk

StudyDesk is a learning workspace for software engineering and AI engineering, built with React and Vite.

- **Roadmaps** read the 21-day and 7-day study schedules from each interview handbook. Pick a start date and add study days to the planner. Completing a linked task updates the roadmap.
- **Study tools** have built-in quizzes and flashcards on data structures, backend development, testing, machine learning, retrieval, and evaluation. Built-in practice works without an API key.
- **Planner, focus timer, study log, and journal** track day-to-day work in your browser. Existing tasks and sessions with older subject labels appear under General.

## Interview handbooks

Open Handbooks from the StudyDesk sidebar. The AI Engineer and AI Full Stack Engineer handbooks retain their supplied HTML, including the study plans, exercises, checklist and hours calculator. The Java Software Engineer handbook adapts the Java, DSA and SQL practice into a general backend interview guide with Spring Boot, a transactional inventory project and Java-focused 21-day and 7-day plans.

The Data Analyst handbook covers Excel, SQL, Python and pandas, statistics, experimentation, Power BI, Tableau and business metrics. Its 21-day and 7-day roadmaps link to the Data Analysis track. The Retail Pulse project includes a downloadable synthetic SQL dataset and reconciliation totals.

At the end of each numbered chapter, open **Prompt for GPT or Claude** to copy an English tutoring prompt for that chapter.

Checklist progress is saved per handbook in the browser. Use Open full page for a standalone view or the handbook’s Print / Save PDF button for a printable copy.

## Run locally

Use Node.js 22.14 or newer.

```sh
npm ci
npm run dev
```

Open [StudyDesk locally](http://localhost:5173). Use `npm run lint` to check the code and `npm run build` to create the production assets.

## Compare progress with friends

On the first visit, enter a display name and choose or generate a six-digit share key. If the key is already in use, choose another. The browser remembers the profile for later visits. On another device, select **Open an existing profile** and enter the saved display name and share key to see its saved totals. Existing four-digit share keys still work. The browser that created the profile publishes shared totals. Other devices save new activity locally. Enter a friend's four- or six-digit key on the Progress page to compare all-time study time, completed tasks, and session counts. The server stores these totals and the display name. Task titles, study topics, and journal entries stay in the browser.

Local development uses SQLite in `.study-data/` by default. To use Atlas locally, set `MONGODB_URI` with the database credentials. When both `MONGODB_APP_USERNAME` and `MONGODB_APP_PASSWORD` are set, StudyDesk uses them for authentication. Set all three variables on Render. StudyDesk stores Atlas share profiles in the `StudyPlanner.progress_profiles` collection.

## Optional Groq assistance

Create a key in the [Groq console](https://console.groq.com/keys). In the project root, create `.env.local` and add the key:

```dotenv
GROQ_API_KEY=your_groq_key
```

You can also set `GROQ_API_KEY_2` and `GROQ_API_KEY_3` for backup credentials from projects in your Groq organization. StudyDesk tries the configured keys in order and skips rate-limited keys until their retry time. Groq's organization-wide quota still applies. [Groq project rate limits](https://console.groq.com/docs/projects#rate-limit-management)

Restart the dev server. StudyDesk uses `openai/gpt-oss-20b` by default. Set `GROQ_MODEL` to a [Groq model with strict structured outputs](https://console.groq.com/docs/structured-outputs#models-with-strict-mode-strict-true) if you prefer another.

Use Study tools for topic-specific quizzes, flashcards, explanations, and notes summaries tailored to your selected engineering track. You can also request feedback on a saved journal entry. Only submitted text is sent to Groq.

In each numbered handbook chapter, **See explanations for these topics** and **See interview answers** open prepared study material. **Ask a follow-up** sends the chapter material and recent messages to Groq.

On Render or Vercel, set the primary and any backup keys in the service's server environment. Vercel serves the endpoint from `api/study.js`. Anyone with access to an enabled endpoint can consume its Groq quota. Static hosting can serve the planner and built-in practice from `dist`.

If the old hardcoded Gemini key is still active, revoke it in Google AI Studio.
