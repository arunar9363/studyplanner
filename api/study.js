import { createStudyHandler } from '../server/studyAssistant.js'

export default createStudyHandler({
  apiKey: process.env.GROQ_API_KEY,
  apiKey2: process.env.GROQ_API_KEY_2,
  apiKey3: process.env.GROQ_API_KEY_3,
  model: process.env.GROQ_MODEL,
})
