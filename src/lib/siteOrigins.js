export const previousOrigin = 'https://studyplanner-zv7u.onrender.com'
export const previousHostname = new URL(previousOrigin).hostname
export const currentOrigin = 'https://studydesk-eng.onrender.com'
export const transferPath = '/transfer-study-data.html'

export function studyApiUrl(path) {
  return window.location.origin === currentOrigin ? previousOrigin + path : path
}
