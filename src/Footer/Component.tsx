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
          <nav aria-label="Footer navigation">
            <a href="/feed.xml">RSS</a>
            <a href="/feed.atom">Atom</a>
            <a href="/feed.json">JSON Feed</a>
            {navItems.map(({ link }, i) => {
              return <CMSLink key={i} {...link} />
            })}
          </nav>
        </div>
      </div>
    </footer>
  )
}
