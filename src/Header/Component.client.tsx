'use client'
import { useHeaderTheme } from '@/providers/HeaderTheme'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React, { useEffect } from 'react'

import type { Header } from '@/payload-types'

import { Logo } from '@/components/Logo/Logo'
import { HeaderNav } from './Nav'
import { ThemeSelector } from '@/providers/Theme/ThemeSelector'

interface HeaderClientProps {
  data: Header
}

export const HeaderClient: React.FC<HeaderClientProps> = ({ data }) => {
  const { headerTheme, setHeaderTheme } = useHeaderTheme()
  const pathname = usePathname()

  useEffect(() => {
    setHeaderTheme(null)
  }, [pathname, setHeaderTheme])

  return (
    <header
      className="site-header relative z-20"
      {...(headerTheme ? { 'data-theme': headerTheme } : {})}
    >
      <div className="container header-inner">
        <Link href="/" className="brand-link" aria-label="cTwelve.net home">
          <Logo />
        </Link>
        <div className="header-tools">
          <HeaderNav data={data} />
          <ThemeSelector />
        </div>
      </div>
    </header>
  )
}
