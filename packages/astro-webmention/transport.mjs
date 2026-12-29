import { lookup } from 'node:dns'
import { get, request } from 'node:https'
import ipaddr from 'ipaddr.js'

const maxBytes = 1024 * 1024
// Filter the addresses used by the socket itself, including on every redirect.
export function publicAddress(address) {
  const ip = ipaddr.process(address)
  return ip.range() === 'unicast' && (ip.kind() === 'ipv4' || ip.match(ipaddr.parse('2000::'), 3))
}

function publicLookup(host, options, done) {
  lookup(host, { ...options, all: true }, (error, addresses) => {
    if (error) return done(error)
    const allowed = addresses.filter((row) => publicAddress(row.address))
    if (!allowed.length) return done(Error('No public address'))
    if (options.all) return done(null, allowed)
    done(null, allowed[0].address, allowed[0].family)
  })
}

export async function download(url, signal, { discovery = false } = {}) {
  const response = await new Promise((resolve, reject) => {
    get(
      url,
      {
        agent: false,
        signal,
        lookup: publicLookup,
        headers: { accept: 'text/html', 'user-agent': 'Astro-Webmention/0.1' },
      },
      resolve,
    ).on('error', reject)
  })
  const { statusCode: status, headers } = response
  try {
    if (status !== 200) return { status, location: headers.location }
    if (headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'text/html') {
      // Non-HTML resources may advertise Webmentions in their Link header.
      if (discovery) return { status, html: '', link: headers.link }
      throw Error('Unsupported document type')
    }
    if (headers['content-encoding'] && headers['content-encoding'] !== 'identity')
      throw Error('Unexpected content encoding')
    const chunks = []
    let size = 0
    for await (const chunk of response) {
      size += chunk.length
      if (size > maxBytes) throw Error('Document too large')
      chunks.push(chunk)
    }
    if (!response.complete) throw Error('Incomplete document')
    return { status, html: Buffer.concat(chunks).toString('utf8'), link: headers.link }
  } finally {
    response.destroy()
  }
}

// Do not forward a notification body across a redirect. Discovery is repeated
// from the target every time a notification is delivered.
export function notify(endpoint, source, target) {
  const body = new URLSearchParams({ source, target }).toString()
  return new Promise((resolve, reject) => {
    const req = request(
      endpoint,
      {
        agent: false,
        signal: AbortSignal.timeout(6000),
        lookup: publicLookup,
        method: 'POST',
        headers: {
          'content-type': 'application/x-www-form-urlencoded',
          'content-length': Buffer.byteLength(body),
          'user-agent': 'Astro-Webmention/0.1',
        },
      },
      (response) => {
        response.destroy()
        resolve(response.statusCode)
      },
    )
    req.on('error', reject)
    req.end(body)
  })
}
