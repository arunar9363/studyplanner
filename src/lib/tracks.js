export const SOFTWARE_TRACK = 'Software Engineering'
export const AI_TRACK = 'AI Engineering'
export const DATA_ANALYSIS_TRACK = 'Data Analysis'
export const DATA_ENGINEERING_TRACK = 'Data Engineering'
export const QA_TRACK = 'QA Engineering'
export const DEVOPS_TRACK = 'DevOps and Cloud'
export const FRONTEND_TRACK = 'Frontend Engineering'
export const BACKEND_TRACK = 'Backend Engineering'
export const BUSINESS_ANALYSIS_TRACK = 'Business Analysis'
export const GENERAL_TRACK = 'General'

export const LEARNING_TRACKS = [
  SOFTWARE_TRACK, AI_TRACK, DATA_ANALYSIS_TRACK, DATA_ENGINEERING_TRACK, QA_TRACK,
  DEVOPS_TRACK, FRONTEND_TRACK, BACKEND_TRACK, BUSINESS_ANALYSIS_TRACK,
]
export const TRACKS = [...LEARNING_TRACKS, GENERAL_TRACK]

export function normalizeTrack(value) {
  return TRACKS.includes(value) ? value : GENERAL_TRACK
}

export function normalizeLearningTrack(value) {
  return LEARNING_TRACKS.includes(value) ? value : SOFTWARE_TRACK
}
