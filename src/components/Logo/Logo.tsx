import clsx from 'clsx'
import React from 'react'
import { siteName } from '@/utilities/site'
import Image from 'next/image'

interface Props {
  className?: string
}

export const Logo = (props: Props) => {
  const { className } = props

  return (
    <span className={clsx('brand', className)}>
      <Image src="/favicon.svg" alt="" width={40} height={40} unoptimized />
      <span className="brand-name">
        {siteName}
        <span className="brand-subtitle">A personal journal</span>
      </span>
    </span>
  )
}
