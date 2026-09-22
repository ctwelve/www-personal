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
      <Image
        className="dark:hidden"
        src="/icons/nib-light.svg"
        alt=""
        width={40}
        height={40}
        unoptimized
      />
      <Image
        className="hidden dark:block"
        src="/icons/nib-dark.svg"
        alt=""
        width={40}
        height={40}
        unoptimized
      />
      <span className="brand-name">
        {siteName}
        <span className="brand-subtitle">A personal journal</span>
      </span>
    </span>
  )
}
