import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createStudyHandler } from './server/studyAssistant.js'
import { createProgressHandler } from './server/progress.js'
import { createProgressStore } from './server/progressStore.js'
import { createFeedbackHandler } from './server/feedback.js'
import { createSiteMigrationMiddleware } from './server/siteMigration.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['GROQ_', 'MONGODB_'])
  const handler = createStudyHandler({
    apiKey: env.GROQ_API_KEY,
    apiKey2: env.GROQ_API_KEY_2,
    apiKey3: env.GROQ_API_KEY_3,
    model: env.GROQ_MODEL,
  })
  const onRender = process.env.RENDER === 'true'
  const store = createProgressStore({
    mongoUri: env.MONGODB_URI,
    mongoDatabase: env.MONGODB_DATABASE || 'StudyPlanner',
    mongoUsername: env.MONGODB_APP_USERNAME,
    mongoPassword: env.MONGODB_APP_PASSWORD,
    requireMongo: onRender,
  })
  const progress = createProgressHandler({ behindProxy: onRender }, store)
  const feedback = createFeedbackHandler(store, { behindProxy: onRender })
  const attach = (server) => {
    server.middlewares.use(createSiteMigrationMiddleware({
      renderHostname: process.env.RENDER_EXTERNAL_HOSTNAME,
      redirect: process.env.STUDYDESK_REDIRECT === 'true',
    }))
    server.middlewares.use('/api/study', handler)
    server.middlewares.use('/api/progress', progress)
    server.middlewares.use('/api/feedback', feedback)
  }
  return {
    envPrefix: 'STUDYDESK_PUBLIC_',
    plugins: [react(), { name: 'studydesk-api', configureServer: attach, configurePreviewServer: attach }],
  }
})
