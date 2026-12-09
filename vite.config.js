import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createStudyHandler } from './server/studyAssistant.js'
import { createProgressHandler } from './server/progress.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['GROQ_', 'DATABASE_URL'])
  const handler = createStudyHandler({ apiKey: env.GROQ_API_KEY, model: env.GROQ_MODEL })
  const onRender = process.env.RENDER === 'true'
  const progress = createProgressHandler({ databaseUrl: env.DATABASE_URL, requireDatabase: onRender, behindProxy: onRender })
  const attach = (server) => {
    server.middlewares.use('/api/study', handler)
    server.middlewares.use('/api/progress', progress)
  }
  return {
    envPrefix: 'STUDYDESK_PUBLIC_',
    plugins: [react(), { name: 'studydesk-api', configureServer: attach, configurePreviewServer: attach }],
  }
})
