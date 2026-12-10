export const NEW_SHARE_KEY_LENGTH = 6
export const NEW_SHARE_KEY_PATTERN = `[0-9]{${NEW_SHARE_KEY_LENGTH}}`
export const SHARE_KEY_PATTERN = `[0-9]{4}|${NEW_SHARE_KEY_PATTERN}`

const newShareKey = new RegExp(`^${NEW_SHARE_KEY_PATTERN}$`)
const shareKey = new RegExp(`^(?:${SHARE_KEY_PATTERN})$`)

export function isNewShareKey(value) {
  return typeof value === 'string' && newShareKey.test(value)
}

export function isShareKey(value) {
  return typeof value === 'string' && shareKey.test(value)
}
