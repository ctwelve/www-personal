# Site icons and installation metadata

The After Hours orbital nib is generated from vector geometry in
`scripts/generate-site-icons.mjs`. Run `node scripts/generate-site-icons.mjs`
after changing the geometry or palette; commit the generated public assets with
the script. The generator uses the existing Sharp dependency.

- `public/favicon.svg` changes its gradient with the browser's light/dark preference.
- `public/favicon.ico` contains 16, 32, and 48 pixel PNG entries on midnight backgrounds.
- `public/icons/nib-light.svg` and `nib-dark.svg` supply the header mark, selected by
  the site's theme styles independently of browser appearance.
- `public/apple-touch-icon.png` is an opaque 180 pixel Apple touch icon.
- `public/icons/app-{192,512,1024}.png` are opaque, square install icons. The OS
  applies its own corner treatment. `app-icon.svg` is the scalable master export.
- `public/icons/maskable-512.png` has additional foreground padding inside the
  central 80%-diameter safe circle for adaptive launcher masks.
- `public/safari-pinned-tab.svg` is a black, transparent Safari template with a
  16-unit viewBox. The mask link supplies its display color; this supports Safari
  surfaces that consume mask icons, including applicable pinned-tab/Touch Bar versions.

`public/site.webmanifest` gives the site a stable root identity, standalone launch
mode, midnight launch background, and a shortcut to the journal. Both public
layouts link it through `src/utilities/siteAppMetadata.ts`; the Payload admin
layout retains its own identity. Browser toolbar colors on the main site follow
the system appearance using media-qualified viewport metadata.

Installed icons use the single midnight treatment: OS handling of dark or tinted
home-screen icons varies. There is no service worker or offline-content promise.
No Windows tile metadata, device-specific splash-screen catalogue, or forced
orientation is included.

After deployment, check the manifest in Chromium DevTools and try Add to Home
Screen / Add to Dock on target devices. Existing installed icons can be cached
independently of browser tabs and may require reinstallation to refresh.

References: [Web app manifests](https://web.dev/learn/pwa/web-app-manifest),
[Safari mask icons](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/pinnedTabs/pinnedTabs.html),
and [WebKit installed-app icon guidance](https://webkit.org/blog/14787/webkit-features-in-safari-17-2/).
