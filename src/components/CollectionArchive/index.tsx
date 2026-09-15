import React from 'react'
import { Card, CardPostData } from '@/components/Card'
export type Props = { blog: CardPostData[] }
export const CollectionArchive: React.FC<Props> = ({ blog }) => (
  <div className="journal-grid">
    {blog.map((entry, index) => (
      <Card key={entry.slug || index} doc={entry} relationTo="blog" showCategories />
    ))}
  </div>
)
