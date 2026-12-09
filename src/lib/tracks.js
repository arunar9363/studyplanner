export const SOFTWARE_TRACK = 'Software Engineering'
export const AI_TRACK = 'AI Engineering'
export const GENERAL_TRACK = 'General'

export const LEARNING_TRACKS = [SOFTWARE_TRACK, AI_TRACK]
export const TRACKS = [...LEARNING_TRACKS, GENERAL_TRACK]

export function normalizeTrack(value) {
  return TRACKS.includes(value) ? value : GENERAL_TRACK
}

export function normalizeLearningTrack(value) {
  return LEARNING_TRACKS.includes(value) ? value : SOFTWARE_TRACK
}
