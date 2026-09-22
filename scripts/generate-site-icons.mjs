import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

// After Hours: one vector master, with no fonts or external asset dependencies.
const directory = new URL('../public/', import.meta.url)
const light = ['#14658c', '#963bbb']
const dark = ['#70e2eb', '#dfa1ff']
const midnight = '#091a2b'

function mark(colors, adaptive = false) {
  return `<defs>
    <linearGradient id="ink" x1="0" y1="0" x2="1" y2="1">
      <stop class="start" stop-color="${colors[0]}"/>
      <stop class="end" offset="1" stop-color="${colors[1]}"/>
    </linearGradient>
    <mask id="orbit-cutout"><rect width="64" height="64" fill="white"/>
      <g transform="rotate(32 32 32)"><path d="M32 5L47 35L42 53H22L17 35Z" fill="black" stroke="black" stroke-width="3"/></g>
    </mask>
  </defs>
  ${adaptive ? `<style>@media(prefers-color-scheme:dark){.start{stop-color:${dark[0]}}.end{stop-color:${dark[1]}}}</style>` : ''}
  <ellipse cx="32" cy="34" rx="28" ry="11" transform="rotate(-24 32 34)" fill="none" stroke="url(#ink)" stroke-width="3.5" mask="url(#orbit-cutout)"/>
  <g transform="rotate(32 32 32)"><path fill="url(#ink)" fill-rule="evenodd" d="M32 5L47 35L42 53H22L17 35ZM30.5 8V29A4.5 4.5 0 1 0 33.5 29V8Z"/></g>`
}

const svg = (body, viewBox = '0 0 64 64') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>\n`.replace(
    /^[ \t]+$/gm,
    '',
  )
const app = (scale) =>
  svg(
    `<rect width="64" height="64" fill="${midnight}"/><g transform="translate(${32 * (1 - scale)} ${32 * (1 - scale)}) scale(${scale})">${mark(dark)}</g>`,
  )
const save = (path, data) => writeFile(new URL(path, directory), data)
const png = (source, size) => sharp(Buffer.from(source)).resize(size, size).png().toBuffer()

await mkdir(new URL('icons/', directory), { recursive: true })
await save('favicon.svg', svg(mark(light, true)))
await save('icons/nib-light.svg', svg(mark(light)))
await save('icons/nib-dark.svg', svg(mark(dark)))
await save('icons/app-icon.svg', app(0.75))
// Safari's template uses black geometry and a transparent background in a 16-unit viewBox.
await save(
  'safari-pinned-tab.svg',
  svg(`<g transform="scale(.25)">${mark(['#000', '#000'])}</g>`, '0 0 16 16'),
)
await save('apple-touch-icon.png', await png(app(0.75), 180))
for (const size of [192, 512, 1024]) {
  await save(`icons/app-${size}.png`, await png(app(0.75), size))
}
// All foreground geometry stays within the central 80%-diameter maskable safe circle.
await save('icons/maskable-512.png', await png(app(0.72), 512))

// Modern ICO entries can contain PNG payloads; keep 16, 32 and 48 px fallbacks.
const sizes = [16, 32, 48]
const payloads = await Promise.all(sizes.map((size) => png(app(0.85), size)))
const header = Buffer.alloc(6 + 16 * sizes.length)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(sizes.length, 4)
let offset = header.length
payloads.forEach((data, index) => {
  const entry = 6 + 16 * index
  header[entry] = sizes[index]
  header[entry + 1] = sizes[index]
  header.writeUInt16LE(1, entry + 4)
  header.writeUInt16LE(32, entry + 6)
  header.writeUInt32LE(data.length, entry + 8)
  header.writeUInt32LE(offset, entry + 12)
  offset += data.length
})
await save('favicon.ico', Buffer.concat([header, ...payloads]))
