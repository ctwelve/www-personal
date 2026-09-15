'use client'

import React from 'react'

import type { Header as HeaderType } from '@/payload-types'

import { CMSLink } from '@/components/Link'
import Link from 'next/link'
import { SearchIcon } from 'lucide-react'

export const HeaderNav: React.FC<{ data: HeaderType }> = ({ data }) => {
  const navItems = data?.navItems || []

  return (
    <nav className="site-nav" aria-label="Main navigation">
      {navItems.length === 0 && <Link href="/blog">Blog</Link>}
      {navItems.map(({ link }, i) => {
        return <CMSLink key={i} {...link} appearance="link" />
      })}
      <Link href="/search" className="search-link">
        <span className="sr-only">Search</span>
        <SearchIcon className="w-[18px]" aria-hidden="true" />
      </Link>
    </nav>
  )
}
