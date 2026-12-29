import { settings } from 'virtual:astro-webmention'
import { neonInbox } from '@ctwelve/astro-webmention/postgres'
import { publisher } from './lib/publish-hook.mjs'

const send = publisher({ settings, inbox: () => neonInbox(settings.site) })
export const POST = ({ request }) => send(request)
