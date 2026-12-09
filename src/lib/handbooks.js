import { AI_TRACK, SOFTWARE_TRACK } from './tracks'

export const HANDBOOKS = [
  {
    id: 'ai-engineer',
    title: 'AI Engineer',
    track: AI_TRACK,
    description: 'Python, machine learning, LLMs, RAG and evaluation.',
    practice: '50 coding exercises · 25 AI build tasks',
    storageKey: 'ai-engineer-handbook-v1',
    checks: 243,
  },
  {
    id: 'ai-full-stack-engineer',
    title: 'AI Full Stack Engineer',
    track: AI_TRACK,
    description: 'TypeScript, React, backend APIs and streaming AI interfaces.',
    practice: '50 coding exercises · 25 build and SQL tasks',
    storageKey: 'ai-fullstack-handbook-v1',
    checks: 238,
  },
  {
    id: 'java-software-engineer',
    title: 'Java Software Engineer',
    track: SOFTWARE_TRACK,
    description: 'Core Java, Spring Boot, DSA, SQL and backend design.',
    practice: '50 coding exercises · 20 SQL exercises',
    storageKey: 'java-software-engineer-handbook-v1',
    checks: 210,
  },
]

export async function fetchHandbook(id, signal) {
  const response = await fetch(import.meta.env.BASE_URL + 'handbooks/' + id + '.html', { signal })
  if (!response.ok) throw new Error('Handbook unavailable')
  return response.text()
}
