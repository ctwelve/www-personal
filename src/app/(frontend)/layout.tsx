import type { Metadata } from 'next'

import { cn } from '@/utilities/ui'
import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'
import React from 'react'
import localFont from 'next/font/local'

import { AdminBar } from '@/components/AdminBar'
import { Footer } from '@/Footer/Component'
import { Header } from '@/Header/Component'
import { Providers } from '@/providers'
import { InitTheme } from '@/providers/Theme/InitTheme'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { draftMode } from 'next/headers'

import './globals.css'
import { getServerSideURL } from '@/utilities/getURL'
import { siteAppMetadata, siteViewport } from '@/utilities/siteAppMetadata'

import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'

const readingFont = localFont({
  src: [
    {
      path: '../../../public/fonts/source-serif-4-normal.woff2',
      weight: '200 900',
      style: 'normal',
    },
    {
      path: '../../../public/fonts/source-serif-4-italic.woff2',
      weight: '200 900',
      style: 'italic',
    },
  ],
  variable: '--font-reading',
  display: 'swap',
  fallback: ['Georgia'],
})

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { isEnabled } = await draftMode()

  return (
    <html
      className={cn(GeistSans.variable, GeistMono.variable, readingFont.variable)}
      lang="en"
      suppressHydrationWarning
    >
      <head>
        <InitTheme />
        <link rel="alternate" type="application/rss+xml" title="RSS" href="/feed.xml" />
        <link rel="alternate" type="application/atom+xml" title="Atom" href="/feed.atom" />
        <link rel="alternate" type="application/feed+json" title="JSON Feed" href="/feed.json" />
        <link href="/safari-pinned-tab.svg" rel="mask-icon" color="#14658c" />
        {/* Vercel Analytics and Speed Insights scripts */}
        <SpeedInsights />
        <Analytics />
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Providers>
          <AdminBar
            adminBarProps={{
              preview: isEnabled,
            }}
          />

          <Header />
          <div id="main-content" className="site-content" tabIndex={-1}>
            {children}
          </div>
          <Footer />
        </Providers>
      </body>
    </html>
  )
}

export const metadata: Metadata = {
  ...siteAppMetadata,
  metadataBase: new URL(getServerSideURL()),
  openGraph: mergeOpenGraph(),
  twitter: {
    card: 'summary_large_image',
  },
}

export const viewport = siteViewport
