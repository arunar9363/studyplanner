import {
  AI_TRACK, BACKEND_TRACK, BUSINESS_ANALYSIS_TRACK, DATA_ANALYSIS_TRACK,
  DATA_ENGINEERING_TRACK, DEVOPS_TRACK, FRONTEND_TRACK, QA_TRACK, SOFTWARE_TRACK,
} from './tracks.js'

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
  {
    id: 'data-analyst',
    title: 'Data Analyst',
    track: DATA_ANALYSIS_TRACK,
    description: 'Excel, SQL, pandas, statistics, experimentation and BI dashboards.',
    practice: '50 analytics exercises · 25 SQL exercises',
    storageKey: 'data-analyst-handbook-v1',
    checks: 217,
  },
  {
    id: 'data-engineer',
    title: 'Data Engineer',
    track: DATA_ENGINEERING_TRACK,
    description: 'SQL, Python, warehouse modeling, Airflow, Spark, Kafka and reliable data pipelines.',
    practice: '50 data engineering exercises · 25 SQL exercises',
    storageKey: 'data-engineer-handbook-v1',
    checks: 217,
  },
  {
    id: 'qa-engineer',
    title: 'QA Engineer',
    track: QA_TRACK,
    description: 'Manual testing, API and SQL validation, Playwright, Selenium and release quality.',
    practice: '50 QA exercises · 25 SQL exercises',
    storageKey: 'qa-engineer-handbook-v1',
    checks: 217,
  },
  {
    id: 'devops-cloud-engineer',
    title: 'DevOps / Cloud Engineer',
    track: DEVOPS_TRACK,
    description: 'Linux, cloud infrastructure, CI/CD, Docker, Kubernetes, Terraform and site reliability.',
    practice: '50 hands-on exercises · 25 troubleshooting drills',
    storageKey: 'devops-cloud-engineer-handbook-v1',
    checks: 217,
  },
  {
    id: 'frontend-engineer',
    title: 'Frontend Engineer',
    track: FRONTEND_TRACK,
    description: 'Browser fundamentals, responsive CSS, TypeScript, React, accessibility and web performance.',
    practice: '50 hands-on exercises · 25 UI interview drills',
    storageKey: 'frontend-engineer-handbook-v1',
    checks: 217,
  },
  {
    id: 'backend-engineer',
    title: 'Backend Engineer',
    track: BACKEND_TRACK,
    description: 'Node.js, TypeScript, API contracts, SQL, transactions, caching and backend system design.',
    practice: '50 hands-on exercises · 25 service design drills',
    storageKey: 'backend-engineer-handbook-v1',
    checks: 217,
  },
  {
    id: 'business-analyst',
    title: 'Business Analyst',
    track: BUSINESS_ANALYSIS_TRACK,
    description: 'Stakeholder discovery, process mapping, requirements, traceability and UAT.',
    practice: '50 hands-on exercises · 25 business case drills',
    storageKey: 'business-analyst-handbook-v1',
    checks: 217,
  },
]

export function handbookAssetPath(filename) {
  return import.meta.env.BASE_URL + 'handbooks/' + filename
}

export async function fetchHandbook(id, signal) {
  const response = await fetch(handbookAssetPath(id + '.html'), { signal })
  if (!response.ok) throw new Error('Handbook unavailable')
  return response.text()
}
