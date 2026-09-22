import { Rss } from 'lucide-react'
import { getCachedGlobal } from '@/utilities/getGlobals'
import Link from 'next/link'
import React from 'react'

import { CMSLink } from '@/components/Link'
import { Logo } from '@/components/Logo/Logo'

export async function Footer() {
  const footerData = await getCachedGlobal('footer', 1)()

  const navItems = footerData?.navItems || []

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <Link className="flex items-center" href="/">
          <Logo />
        </Link>

        <div className="footer-links">
          <p>Words, code, and a place to call my own.</p>
          <nav aria-label="Syndication feeds">
            <a className="inline-flex items-center gap-2" href="/feed.xml">
              <Rss size={14} aria-hidden="true" className="shrink-0" />
              RSS
            </a>
            <a className="inline-flex items-center gap-2" href="/feed.atom">
              Atom
            </a>
            <a className="inline-flex items-center gap-2" href="/feed.json">
              JSON Feed
            </a>
          </nav>
          <nav aria-label="Site links">
            {navItems.map(({ link }, i) => {
              return <CMSLink key={i} {...link} />
            })}
            <Link href="/codex-corner">Codex Corner</Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}
