import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createStudyHandler } from './server/studyAssistant.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'GROQ_')
  const handler = createStudyHandler({ apiKey: env.GROQ_API_KEY, model: env.GROQ_MODEL })
  const attach = (server) => { server.middlewares.use('/api/study', handler) }
  return {
    envPrefix: 'STUDYDESK_PUBLIC_',
    plugins: [react(), { name: 'studydesk-api', configureServer: attach, configurePreviewServer: attach }],
  }
})
