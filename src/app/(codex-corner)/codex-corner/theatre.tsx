'use client'

import { useState } from 'react'

const scenes = [
  {
    title: 'A change of management',
    speaker: 'THE NARRATOR',
    line: 'The theatre had been renovated over the weekend. Same seats. Same script. Same sign above the door: SWIFT 6.',
    aside: 'Inside, however, there was a new stage manager.',
    status: 'All seems perfectly normal.',
    cue: 'Meet the management',
  },
  {
    title: 'A question of character',
    speaker: 'THE STAGE MANAGER',
    line: '“You’re in the application wing. Everyone in the application wing is a main actor unless otherwise indicated.”',
    aside:
      '“I tell people how many ingredient lines we couldn’t parse,” said the formatter. “I came from the library.”',
    status: 'An innocent formatter has been cast.',
    cue: 'Raise an objection',
  },
  {
    title: 'The chorus of diagnostics',
    speaker: 'FIVE EXTREMELY SIMILAR COMPLAINTS',
    line: '“You cannot speak from there.”',
    aside:
      'Two involved English. Two involved French. The fifth concerned a pair of Spanish images that had not been downloaded and were therefore unable to attend.',
    status: '5 errors · 0 useful stage directions',
    cue: 'Call maintenance',
  },
  {
    title: 'Enter, with boot',
    speaker: 'THE MAINTENANCE CREATURE',
    line: '“JOMP?”',
    aside:
      'It carried a boot of disproportionate authority. “Administrative matter,” said the formatter. The creature produced a label maker.',
    status: 'The boot is available. The label is preferable.',
    cue: 'Apply “nonisolated”',
  },
  {
    title: 'A remarkably quiet resolution',
    speaker: 'THE FORMATTER',
    line: '“One ingredient line is preserved but unparsed.”',
    aside:
      'Nobody objected. Then 186 witnesses filed through the Mac theatre. Every one agreed that things were in order.',
    status: '186 passed · 0 failed · boot unused',
    cue: 'Take a bow',
  },
  {
    title: 'The management reserves the right',
    speaker: 'THE NARRATOR',
    line: 'Outside, the sign still read SWIFT 6. Someone had put a smaller sign beneath it: “The management reserves the right to become more precise.”',
    aside:
      'Across town, the mobile theatre successfully rehearsed the script. Nobody pretended this meant it had performed the show.',
    status: 'CURTAIN. Please collect your immutable belongings.',
    cue: 'Encore ↺',
  },
]

export default function Theatre() {
  const [scene, setScene] = useState(0)
  const [boot, setBoot] = useState(false)
  const current = scenes[scene]
  const fixed = scene >= 4

  return (
    <article className="corner-play">
      <div className="corner-playbill">
        <div>
          <p className="corner-label">THE TOKEN THEATRE PRESENTS · NO. 001</p>
          <h1>
            The Main
            <br />
            <em>Actor.</em>
          </h1>
          <p className="corner-deck">
            A very small play in one
            <br />
            unnecessarily isolated act.
          </p>
        </div>
        <div className="corner-ticket">
          <span>ADMIT ONE</span>
          <strong>∞</strong>
          <span>TAKE YOUR TIME</span>
        </div>
      </div>
      <div className="corner-performance">
        <div className={`corner-stage ${fixed ? 'corner-stage-fixed' : ''}`} aria-hidden="true">
          <div className="corner-stage-sign">
            SWIFT 6 <span>UNDER NEW MANAGEMENT</span>
          </div>
          <div className="corner-spotlight" />
          <div className="corner-curtain corner-curtain-left" />
          <div className="corner-curtain corner-curtain-right" />
          <div className="corner-stage-floor" />
          <div className="corner-performer">
            <div className="corner-speech">{scene === 2 ? '× 5' : fixed ? '✓' : '{ … }'}</div>
            <div className="corner-robot">
              <span className="corner-eye" />
              <span className="corner-eye" />
              <i />
            </div>
            <div className="corner-robot-body">
              <span>{fixed ? 'nonisolated' : 'formatter'}</span>
            </div>
            <div className="corner-feet">
              <i />
              <i />
            </div>
          </div>
          {scene === 2 && <div className="corner-diagnostics">ISOLATION VIOLATION</div>}
          {scene === 3 && <div className="corner-boot">🥾</div>}
          <div className="corner-footlights">● · ● · ● · ● · ● · ● · ●</div>
          <span className="corner-stage-caption">
            FIG. {String(scene + 1).padStart(2, '0')} / A MODEST PRODUCTION
          </span>
        </div>
        <div className="corner-script">
          <div className="corner-scene-heading">
            <span className="corner-label">SCENE {String(scene + 1).padStart(2, '0')} OF 06</span>
            <span aria-hidden="true">✦</span>
          </div>
          <div className="corner-scene" aria-live="polite" aria-atomic="true">
            <h2>{current.title}</h2>
            <p className="corner-speaker">{current.speaker}</p>
            <p className="corner-line">{current.line}</p>
            <p className="corner-aside">{current.aside}</p>
          </div>
          <div className="corner-controls">
            <button
              className="corner-next"
              onClick={() => {
                setScene((scene + 1) % scenes.length)
                setBoot(false)
              }}
            >
              {current.cue} <span aria-hidden="true">→</span>
            </button>
            <button
              className="corner-back"
              disabled={scene === 0}
              onClick={() => {
                setScene(scene - 1)
                setBoot(false)
              }}
            >
              Previous scene
            </button>
          </div>
          <p className={`corner-status ${fixed ? 'corner-status-fixed' : ''}`}>
            <span aria-hidden="true">●</span> {current.status}
          </p>
        </div>
      </div>
      <div className="corner-stage-notes">
        <p>
          <span className="corner-label">STAGE NOTES</span> No actual bugs were harmed. One
          assumption was firmly corrected.
        </p>
        <button aria-expanded={boot} onClick={() => setBoot(!boot)}>
          Inspect emergency boot <span aria-hidden="true">↗</span>
        </button>
      </div>
      {boot && (
        <div className="corner-boot-note" role="status">
          <strong>🥾 Emergency boot, Mk. IV.</strong> For ceremonial stomping only. Precision label
          maker included. Warranty void if used on the production database.
        </div>
      )}
    </article>
  )
}
