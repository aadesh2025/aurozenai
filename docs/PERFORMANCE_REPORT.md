# AUROZEN AI performance report

Assessment date: 2026-12-05

## Summary

The site is already mostly static and uses Next.js image optimization, self-hosted fonts, and lightweight CSS animation. The performance work keeps the visual design intact while reducing work on initial page load: the command palette and its catalog are loaded only when opened, scroll-driven UI state is updated at most once per animation frame, and the small monospace font is no longer preloaded on every route. The VICERO hero image uses Next.js 16's `preload` option.

## Before and after measurements

| Measure | Before | After | Change |
| --- | ---: | ---: | ---: |
| Home first-load JavaScript, uncompressed | 562,417 bytes | 529,191 bytes | -33,226 bytes (-5.9%) |
| VICERO dashboard image | 240,876-byte PNG | 11,078-byte AVIF at 640px | -95.4% bytes |
| Production build | Existing build diagnostic | `next build` passed | 85 static-generation entries |

The before value is from the existing `.next/diagnostics/route-bundle-stats.json` artifact. A fresh baseline build could not complete because `next.config.ts` contained duplicate `headers()` functions; the duplicate was consolidated before the successful after build. The JavaScript numbers are build diagnostics, not transferred gzip/Brotli sizes.

The image comparison uses the source `public/vicero/light/dashboard.png` size and the live 640px optimized image response with AVIF negotiation. It compares different dimensions and formats, and is a representative mobile-sized request rather than a byte-for-byte codec comparison.

No Lighthouse run, browser trace, or CrUX/RUM data was available in this environment. Therefore, LCP, CLS, and INP field values are not claimed; validate them on representative mobile devices and with production traffic before setting numeric Core Web Vitals targets.

## Audit findings and changes

### Images and layout stability

- `next.config.ts` negotiates AVIF and WebP for optimized images.
- The homepage and VICERO pages use `next/image` with explicit intrinsic dimensions and responsive `sizes`. The below-the-fold homepage screenshot remains lazy-loaded by the component default; the visible VICERO dashboard is preloaded.
- The 16 VICERO PNG screenshots total about 3.03 MiB (largest: about 0.27 MiB). They are UI screenshots where text sharpness matters; Next's image optimizer serves negotiated formats and responsive sizes, so the source PNGs were retained.
- Explicit dimensions reserve image space and reduce layout-shift risk. The Cal.com iframe also has a fixed responsive height and is limited to booking routes.

### Fonts and rendering

- `next/font/google` downloads and self-hosts the Inter, Instrument Serif, Space Grotesk, and JetBrains Mono font files at build time; browsers do not contact Google Fonts.
- The main text and display fonts retain their existing preload behavior. JetBrains Mono is not preloaded globally, avoiding a low-priority font preload on every route.
- Public content routes are statically generated. The production build reported 85 static-generation entries; `/api/lead` is request-handled.
- The theme initialization remains a small inline script to avoid a theme flash. JSON-LD is non-executable structured data.

### JavaScript and interaction responsiveness

- `CommandPaletteHost` dynamically imports the palette and its search catalogs only after a user opens it with the button or `Ctrl/Cmd+K`.
- Header and mobile action-bar scroll work is coalesced with `requestAnimationFrame`, and state updates are skipped when the visible state has not changed.
- The automation builder already waits until it approaches the viewport before loading. No new runtime dependency was added; the existing `nodemailer` and Upstash packages serve the lead API.
- These changes reduce unnecessary initial JavaScript and avoid doing repeated layout/state work for every scroll event. They are intended to improve responsiveness, but do not substitute for measured INP.

### CSS, animation, and third parties

- Tailwind CSS is compiled for production; there is no separate runtime CSS-in-JS library.
- Existing effects remain in place. Marquee and reveal effects use transforms/opacity; scroll-driven animation is CSS-only where supported; reduced-motion preferences disable nonessential motion. The small hero SVG motion is retained.
- No global third-party analytics or script tags were found. Cal.com is embedded as an iframe only on booking routes; lead delivery is server-side.

### Caching

- Next.js/Vercel serves build-generated, content-hashed `/_next/static` assets with platform-managed caching, and the Next image optimizer caches transformed image variants.
- Public source assets use stable filenames and no custom immutable cache rule was added; immutable caching should only be used for versioned asset URLs to avoid stale content after replacements.

## Validation

- `npm run build` — passed with Next.js 16.5.0; static generation completed for 85 entries.
- `npm run lint` — passed.
- `git diff --check` — passed before commit.
