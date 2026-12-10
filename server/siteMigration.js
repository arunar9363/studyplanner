import { currentOrigin, previousOrigin, transferPath } from '../src/lib/siteOrigins.js'

const previousHost = new URL(previousOrigin).hostname

export function createSiteMigrationMiddleware({ renderHostname, redirect }) {
  return (request, response, next) => {
    if (renderHostname !== previousHost || !request.url?.startsWith('/')) return next()

    const path = request.url.split('?')[0]
    if (path.startsWith('/api/')) {
      response.setHeader('Vary', 'Origin')
      if (request.headers.origin !== currentOrigin) return next()

      response.setHeader('Access-Control-Allow-Origin', currentOrigin)
      response.setHeader('Access-Control-Expose-Headers', 'Retry-After')
      if (request.method !== 'OPTIONS') return next()

      response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS')
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
      response.writeHead(204)
      return response.end()
    }

    if (!redirect || path === transferPath || !['GET', 'HEAD'].includes(request.method)) return next()

    // Keep the requested path and query when users follow an existing link.
    response.writeHead(302, { Location: currentOrigin + request.url, 'Cache-Control': 'no-store' })
    response.end()
  }
}
