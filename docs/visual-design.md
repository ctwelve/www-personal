# Personal site visual direction

After Hours pairs an orbital fountain-pen nib with midnight navy, cyan, and
lavender. Light mode uses pale violet paper and deeper teal/violet ink. The
reading layout remains editorial, with color providing continuity between the
site, its hero artwork, and its installed icon.

## Typography

- Source Serif 4 for body text, introductions, and article prose.
- Geist Sans for headings, navigation, captions, and interface labels.
- Geist Mono for code.

Source Serif 4 is self-hosted through `next/font/local`. The normal and italic
Latin variable fonts come from `@fontsource-variable/source-serif-4` version
5.3.0; their SIL Open Font License is retained in `public/fonts`.

## Light and dark themes

| Role            | Light     | Dark      |
| --------------- | --------- | --------- |
| Page            | `#f6f5fa` | `#091a2b` |
| Text            | `#20263d` | `#e8eaf6` |
| Link / cyan end | `#14658c` | `#70e2eb` |
| Violet end      | `#963bbb` | `#dfa1ff` |
| Secondary text  | `#60657c` | `#acb7d0` |
| Surface         | `#ffffff` | `#10243a` |
| Border          | `#d6d5e6` | `#30435d` |

The theme preference store provides Light, Dark, and Auto. Auto follows the
operating system. Semantic CSS variables carry these colors through shared
controls, hero overlays, and page components. The browser's media-qualified
main-site toolbar colors match the page backgrounds.

## Layout and identity

The masthead pairs the orbital nib with a lighter cTwelve.net wordmark and a thin
teal-to-violet or cyan-to-lavender rule. Very faint radial washes add depth to
page and footer backgrounds. Text remains solid-colored. Rounded controls and
journal images soften the reading layout without animated effects.

The default homepage introduces the journal and shows its latest three published
entries. A CMS-authored homepage takes precedence. Blog listings use open rows
and thin rules. Article prose has a maximum reading width of 680 pixels.

All page heroes have a 32 pixel gap before the next content block. Medium and
high-impact media captions use 14 pixel sans-serif text. High-impact copy uses a
compact translucent panel above the image; its caption follows the page theme.

Shared styling includes visible keyboard focus, a skip link, responsive layouts,
and reduced-motion support. Feeds, author/category/archive links, structured
metadata, and microformats remain part of the publishing interface.

See [site-icons.md](site-icons.md) for icon generation and installation metadata.
