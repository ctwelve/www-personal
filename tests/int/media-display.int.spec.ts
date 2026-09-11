import React from 'react'
import { render, cleanup } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { Media } from '@/components/Media'

afterEach(cleanup)

it('renders the stored video URL including its Blob host and folder prefix', () => {
  const { container } = render(
    React.createElement(Media, {
      resource: {
        id: 1,
        createdAt: '2026-09-11T00:00:00Z',
        updatedAt: '2026-09-11T00:00:00Z',
        mimeType: 'video/mp4',
        filename: 'trip.mp4',
        url: 'https://example.public.blob.vercel-storage.com/media/trips/trip.mp4',
      },
    }),
  )
  expect(container.querySelector('video source')?.getAttribute('src')).toBe(
    'https://example.public.blob.vercel-storage.com/media/trips/trip.mp4',
  )
})
