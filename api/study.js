import { createStudyHandler } from '../server/studyAssistant.js'

export default createStudyHandler({ apiKey: process.env.GROQ_API_KEY, model: process.env.GROQ_MODEL })
