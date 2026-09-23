'use client'

import { useId, useState } from 'react'

const forecasts = {
  sun: {
    label: 'Golden hour',
    symbol: '☀',
    title: 'The afternoon has no further questions.',
    description: 'A tiny cabin catches the last warm light. The sea is calm. The chair is empty.',
    note: 'The kettle is on. Whatever it was can wait.',
  },
  rain: {
    label: 'A little rain',
    symbol: '☂',
    title: 'Excellent weather for remaining indoors.',
    description: 'Soft rain falls over the island. A warm window shines beneath a slate-blue sky.',
    note: 'Nothing is leaking. That is simply the roof applauding.',
  },
  night: {
    label: 'After hours',
    symbol: '✧',
    title: 'The universe has switched to quiet mode.',
    description: 'Stars and a crescent moon watch over the cabin. Its window is still warmly lit.',
    note: 'All outstanding matters have been referred to the moon.',
  },
}

type Weather = keyof typeof forecasts
const weatherChoices: Weather[] = ['sun', 'rain', 'night']
const stars = [
  [66, 73],
  [150, 125],
  [241, 54],
  [319, 110],
  [414, 64],
  [567, 144],
  [520, 47],
  [92, 183],
]

export default function PocketWeather() {
  const [weather, setWeather] = useState<Weather>('sun')
  const skyID = useId()
  const titleID = useId()
  const forecast = forecasts[weather]

  return (
    <section
      id="intermission"
      className="corner-weather"
      aria-labelledby={titleID}
      data-weather={weather}
    >
      <div className="corner-weather-copy">
        <p className="corner-label">INTERMISSION · NO. 002</p>
        <h2 id={titleID}>
          Off the <em>clock.</em>
        </h2>
        <p className="corner-weather-deck">
          Somewhere, there is a very small island with absolutely nothing on its agenda.
        </p>
        <fieldset className="corner-weather-controls">
          <legend className="corner-label">YOU MAY ARRANGE THE WEATHER</legend>
          <div>
            {weatherChoices.map((choice) => (
              <button
                key={choice}
                type="button"
                aria-pressed={weather === choice}
                onClick={() => setWeather(choice)}
              >
                <span aria-hidden="true">{forecasts[choice].symbol}</span> {forecasts[choice].label}
              </button>
            ))}
          </div>
        </fieldset>
        <p className="corner-weather-footnote">
          No score. No streak. No particular reason to hurry.
        </p>
      </div>
      <figure className="corner-weather-picture">
        <svg viewBox="0 0 640 420" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id={skyID} x2="0" y2="1">
              <stop stopColor="var(--weather-sky)" />
              <stop offset="1" stopColor="var(--weather-horizon)" />
            </linearGradient>
          </defs>
          <path fill={`url(#${skyID})`} d="M0 0h640v420H0z" />
          {weather === 'sun' && <circle cx="463" cy="116" r="43" fill="#f9dc92" />}
          {weather === 'night' && (
            <g fill="#f2e9bf">
              <path d="M475 68a35 35 0 1 0 31 54 36 36 0 0 1-31-54Z" />
              {stars.map(([x, y]) => (
                <path
                  key={x}
                  d={`M${x} ${y - 4}v8m-4-4h8`}
                  fill="none"
                  stroke="#e4dfbf"
                  strokeWidth="1.5"
                />
              ))}
            </g>
          )}
          <g fill="var(--weather-cloud)" opacity=".7">
            <path d="M68 103c0-13 12-20 25-18 4-24 39-24 45-5 15-8 34 3 32 17 18-3 27 6 26 15H68Z" />
            <path d="M360 171c-2-12 12-22 26-16 6-19 32-20 42-4 15-5 28 4 29 17h36v9H360Z" />
          </g>
          <path fill="var(--weather-sea)" d="M0 261q160-12 320 0t320 0v159H0Z" />
          <g
            stroke="var(--weather-ripple)"
            strokeWidth="2"
            fill="none"
            opacity=".6"
            strokeLinecap="round"
          >
            <path d="M32 289h60m-22 14h36m401-11h81m-60 18h31M78 365h82m322-15h56M270 397h105" />
            <path d="M181 349q138 22 282 0m-241 21q110 12 195 0" />
          </g>
          <path
            fill="#666b51"
            d="M139 313q57-38 112-36l167 8q52 9 93 35-60 35-176 35-135 0-196-42Z"
          />
          <path
            fill="var(--weather-grass)"
            d="M139 309q54-40 128-36l151 6q56 14 93 35-99 29-189 20-115 5-183-25Z"
          />
          <path fill="#ccbd92" d="M319 285q-12 19 32 37l48 12-27 4q-83-13-78-53Z" />
          <g stroke="#414d40" strokeWidth="3" strokeLinejoin="round">
            <path fill="#d4c7a1" d="M251 214h109v77H251Z" />
            <path fill="#baa983" d="m360 214 34 20v55l-34 2Z" />
            <path fill="#985a43" d="m236 217 71-61 68 61Z" />
            <path fill="#713f35" d="m307 156 37 13 61 68-30-20Z" />
            <path fill="#786e58" d="M349 181v-30h15v48" />
            <path fill="#596854" d="M319 246h24v45h-24Z" />
            <path fill="#f5d58e" d="M270 240h27v28h-27Z" />
            <path d="M283.5 240v28m-13.5-14h27" fill="none" />
          </g>
          <g fill="none" stroke="#eee3c4" opacity=".65" strokeWidth="3" strokeLinecap="round">
            <path d="M357 137c-15-14 16-22 1-38m10 38c-6-9 11-17 5-27" />
          </g>
          <g stroke="#3e5140" strokeWidth="5" strokeLinecap="round">
            <path d="M199 295v-77" />
            <path d="m199 211-28 51h56Zm0 23-34 49h68Z" fill="#566d4d" strokeWidth="2" />
          </g>
          <g fill="none" stroke="#644b38" strokeWidth="4" strokeLinecap="round">
            <path d="m429 286 5 24m-29-12 37-6m-29 2-8-25m9 27-5 17m-9-43 22-5 7 23" />
          </g>
          <g fill="#e0c990">
            <ellipse cx="230" cy="310" rx="8" ry="3" />
            <ellipse cx="460" cy="318" rx="10" ry="3" />
          </g>
          {weather === 'rain' && (
            <g stroke="#d3e1dc" strokeWidth="2" opacity=".5" strokeLinecap="round">
              {Array.from({ length: 20 }, (_, index) => {
                const x = 28 + ((index * 97) % 590)
                const y = 24 + ((index * 67) % 300)
                return <path key={index} d={`m${x} ${y} -6 15`} />
              })}
            </g>
          )}
          <text
            x="28"
            y="394"
            fill="var(--weather-ink)"
            fontFamily="monospace"
            fontSize="9"
            letterSpacing="2"
          >
            THE DEPARTMENT OF TAKING A MOMENT
          </text>
        </svg>
        <figcaption aria-live="polite" aria-atomic="true">
          <strong>{forecast.title}</strong>
          <span className="corner-weather-description">{forecast.description}</span>
          <span>{forecast.note}</span>
        </figcaption>
      </figure>
    </section>
  )
}
