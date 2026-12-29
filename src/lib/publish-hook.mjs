import { createRemoteJWKSet, jwtVerify } from 'jose'
import { publishUpdates } from '@ctwelve/astro-webmention/publisher'

const issuer = 'https://token.actions.githubusercontent.com'
const keys = createRemoteJWKSet(new URL(issuer + '/.well-known/jwks'))
const audience = 'https://ctwelve.net/api/webmention/send/'

export async function authorize(token) {
  const { payload } = await jwtVerify(token, keys, {
    issuer,
    audience,
    algorithms: ['RS256'],
    requiredClaims: ['exp', 'iat'],
    maxTokenAge: '5m',
  })
  return trustedWorkflow(payload)
}

export function trustedWorkflow(payload) {
  return (
    payload.repository_id === '1363619330' &&
    payload.repository === 'ctwelve/www-personal' &&
    payload.ref === 'refs/heads/main' &&
    payload.workflow_ref ===
      'ctwelve/www-personal/.github/workflows/webmentions.yml@refs/heads/main' &&
    ['repository_dispatch', 'workflow_dispatch'].includes(payload.event_name)
  )
}

export function publisher({ settings, inbox, auth = authorize, publish = publishUpdates }) {
  return async (request) => {
    if (process.env.VERCEL_ENV !== 'production' || !settings.publicationsURL)
      return new Response(null, { status: 404 })
    const token = /^Bearer (\S+)$/.exec(request.headers.get('authorization') || '')?.[1]
    if (!token || !(await auth(token).catch(() => false)))
      return new Response(null, { status: 401 })
    const commit = request.headers.get('x-publication-commit')
    if (!commit || commit !== process.env.VERCEL_GIT_COMMIT_SHA)
      return new Response(null, { status: 409 })
    try {
      const response = await fetch(settings.publicationsURL, {
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(6000),
      })
      if (!response.ok) throw Error('Publication index unavailable')
      const entries = await response.json()
      const stats = await publish({ site: settings.site, inbox: inbox(), entries })
      return Response.json(stats, { headers: { 'cache-control': 'no-store' } })
    } catch {
      return new Response(null, { status: 503 })
    }
  }
}
