# Personal site visual direction

This first direction pairs an editorial reading layout with cool blue colors and
a compact C12 identity. Homepage copy and the monogram remain open to refinement.

## Typography

- Source Serif 4 for body text, introductions, and article prose.
- Geist Sans for headings, navigation, and interface labels.
- Geist Mono for code.

Source Serif 4 is self-hosted through `next/font/local`. The normal and italic
Latin variable fonts come from `@fontsource-variable/source-serif-4` version
5.3.0; their SIL Open Font License is retained in `public/fonts`.

## Light and dark themes

| Role | Light | Dark |
| --- | --- | --- |
| Page | `#f6f8fc` | `#0b1424` |
| Text | `#14243c` | `#e2e9f5` |
| Accent/link | `#2157c8` | `#8eb6ff` |
| Secondary text | `#53647e` | `#a6b7cf` |
| Surface | `#ffffff` | `#111f34` |
| Border | `#ccd7e7` | `#2a3c57` |

The existing theme preference store provides Light, Dark, and Auto. Auto follows
the operating system. Semantic CSS variables keep the two palettes consistent
across shared controls and page components.

## Layout and identity

The masthead uses a cobalt C12 mark and the cTwelve.net wordmark. The SVG favicon
is the source artwork; the ICO includes 16, 32, and 48 pixel renditions.

The default homepage introduces the journal and shows its latest three published
entries. A CMS-authored homepage still takes precedence. Blog listings use open
rows and thin rules. Article titles and attribution sit above the hero image;
article prose has a maximum reading width of 680 pixels.

Shared styling includes visible keyboard focus, a skip link, responsive layouts,
and reduced-motion support. Feeds, author/category/archive links, structured
metadata, and microformats remain part of the publishing interface.
