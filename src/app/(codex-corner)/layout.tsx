import type { ReactNode } from 'react'
import localFont from 'next/font/local'
import './corner.css'

const print = localFont({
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
  variable: '--corner-serif',
  display: 'swap',
})

export default function CornerLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={print.variable}>
      <body className="corner-body">
        <a className="corner-skip" href="#corner-main">
          Skip to the performance
        </a>
        {children}
      </body>
    </html>
  )
}
