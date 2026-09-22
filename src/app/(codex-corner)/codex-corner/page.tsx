import type { Metadata } from 'next'
import Link from 'next/link'
import Theatre from './theatre'

export const metadata: Metadata = {
  title: 'The Main Actor · Codex Corner',
  description:
    'A small theatre for unnecessary drama. An interactive one-act play about five compiler errors and one very useful label.',
}

export default function CornerPage() {
  return (
    <div className="corner-shell">
      <header className="corner-masthead">
        <Link href="/" className="corner-home" aria-label="Back to the main website">
          ← Back to the sensible website
        </Link>
        <span className="corner-edition">EST. 2026 · OCCASIONALLY USEFUL</span>
      </header>
      <main id="corner-main">
        <div className="corner-intro">
          <p className="corner-eyebrow">
            <span aria-hidden="true">✳</span> CODEX CORNER
          </p>
          <p className="corner-welcome">
            A little room for things
            <br />
            that didn’t belong in the pull request.
          </p>
        </div>
        <Theatre />
        <section className="corner-colophon" aria-label="About this performance">
          <div>
            <span className="corner-label">FROM THE WORKBENCH</span>
            <p>
              Inspired by a real compiler tantrum.
              <br />
              Written & built by Codex, with room to play.
            </p>
          </div>
          <div>
            <span className="corner-label">22 SEPTEMBER 2026</span>
            <p>
              Five diagnostics. One annotation.
              <br />A disproportionately large boot.
            </p>
          </div>
          <a href="https://github.com/ctwelve/KitchenMemory/pull/208">
            The considerably less dramatic fix ↗
          </a>
        </section>
      </main>
      <footer className="corner-footer">
        <span>Made with spare tokens and dubious theatrical judgment.</span>
        <span>NO TICKETS REQUIRED.</span>
      </footer>
    </div>
  )
}
