'use client'
import { useHeaderTheme } from '@/providers/HeaderTheme'
import React, { useEffect } from 'react'

import type { Page } from '@/payload-types'

import { CMSLink } from '@/components/Link'
import { Media } from '@/components/Media'
import RichText from '@/components/RichText'

export const HighImpactHero: React.FC<Page['hero']> = ({ links, media, richText }) => {
  const { setHeaderTheme } = useHeaderTheme()

  useEffect(() => {
    setHeaderTheme('dark')
  })

  const heroMedia = media && typeof media === 'object' ? media : null
  const hasLinks = Array.isArray(links) && links.length > 0

  return (
    <figure className="page-hero">
      <div
        className="relative isolate -mt-16 min-h-[80vh] bg-background pt-6 pb-8"
        data-theme="dark"
      >
        {heroMedia && (
          <Media
            className="absolute inset-0 -z-10"
            fill
            imgClassName="object-cover"
            videoClassName="h-full object-cover"
            priority
            size="100vw"
            resource={heroMedia}
          />
        )}
        {(richText || hasLinks) && (
          <div className="container relative">
            <div className="w-fit max-w-[30rem] rounded-lg border border-white/20 bg-black/55 p-4 text-white backdrop-blur-md md:p-5">
              {richText && (
                <RichText className="hero-overlay-copy" data={richText} enableGutter={false} />
              )}
              {hasLinks && (
                <ul className="mt-4 flex flex-wrap gap-3">
                  {links.map(({ link }, i) => (
                    <li key={i}>
                      <CMSLink {...link} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
      {heroMedia?.caption && (
        <figcaption className="container mt-2">
          <RichText className="hero-caption" data={heroMedia.caption} enableGutter={false} />
        </figcaption>
      )}
    </figure>
  )
}
