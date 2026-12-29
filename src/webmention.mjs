import { settings } from 'virtual:astro-webmention'
import { createReceiver, targetIndex } from '@ctwelve/astro-webmention/receiver'
import { neonInbox } from '@ctwelve/astro-webmention/postgres'
import { waitUntil } from '@vercel/functions'

const receive = createReceiver({
  site: settings.site,
  accepts: targetIndex(settings.manifestURL),
  inbox: () => neonInbox(settings.site),
  waitUntil,
})

export const POST = ({ request }) => receive(request)
