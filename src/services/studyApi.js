import { studyApiUrl } from '../lib/siteOrigins'

async function sendStudyRequest(data, signal) {
  const response = await fetch(studyApiUrl('/api/study'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
  })
  const body = await response.json().catch(() => null)
  if (!response.ok || !body || !Object.hasOwn(body, 'result')) {
    const error = new Error(body?.error || 'The study server is unavailable. Please try again.')
    const retryAfter = Number(response.headers.get('Retry-After'))
    if (response.status === 429 && Number.isFinite(retryAfter) && retryAfter > 0) {
      error.retryAt = Date.now() + retryAfter * 1000
    }
    throw error
  }
  return body.result
}

export function requestStudy(mode, text, signal, track) {
  return sendStudyRequest({ mode, text, track }, signal)
}

let handbookRetryAt = 0

export async function requestHandbookTutor(chapter, track, { action, text }, history, signal) {
  if (handbookRetryAt > Date.now()) {
    throw Object.assign(new Error('The chapter tutor is busy. You can retry when the timer ends.'), { retryAt: handbookRetryAt })
  }
  try {
    return await sendStudyRequest({ mode: 'handbook', chapter, track, action, text, history }, signal)
  } catch (error) {
    if (error.retryAt) handbookRetryAt = Math.max(handbookRetryAt, error.retryAt)
    throw error
  }
}
