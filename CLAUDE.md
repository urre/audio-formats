# Audio and Formats

A small Astro site that catalogues digital audio formats (FLAC, MP3, DSD, MQA, …)
and compares them in a sortable table. Deployed at
https://audio-and-formats.vercel.app/

## Commands

```bash
npm install      # install dependencies
npm run dev      # dev server, default port 4321
                 # .claude/launch.json pins this project to 4327, because
                 # other local Astro projects already squat on 4321-4323
npm run build    # production build to dist/
npm run preview  # serve the built site
```

There is no test suite and no linter configured. "Does it build and look right"
is the bar: run `npm run build` after non-trivial changes.

## Stack

- **Astro 5** with the MDX and React integrations, static output.
- **React 19** for the one interactive island (`AudioTable`).
- **open-props** for design tokens, plain CSS in `src/styles/global.css`.
- **TypeScript** extending `astro/tsconfigs/strict`.
- Node pinned to 20.12.2 in `.nvmrc`.

## Layout

```
src/
  consts.ts              site title + description, imported everywhere
  content.config.ts      the `formats` collection schema (Astro 5 glob loader)
  content/formats/*.mdx  one file per audio format — the actual content
  services.ts            streaming service names, labels, icons and links
  components/
    AudioTable.tsx       React island: the sortable, filterable table
    BaseHead.astro       <head> tags, SEO, canonical URL
    ThemeToggle.astro    light and dark switcher, in the header
    Header.astro, Footer.astro
  layouts/BlogPost.astro layout for a single format page
  pages/
    index.astro          home: loads the collection, renders AudioTable
    [...slug].astro      one page per format
    llms.txt.ts          the collection as plain text, for crawlers
    og/[...slug].png.ts  generated social cards
public/
  icons/technologies/    per-format logos (svg, atmos is png)
  icons/services/        streaming service logos (Tidal, Qobuz, …)
```

## Content model

Each format is an `.mdx` file in `src/content/formats/` whose frontmatter is
validated by the Zod schema in `src/content.config.ts`. Required: `title`,
`description`, `pubDate`. Everything else is optional, but `AudioTable` reads
`logo`, `highres`, `sampleFrequency`, `bitDepth`, `bitRate`, `compression`,
`fileFormats`, `streaming` and `audiophileLevel` — a format missing those shows
up with blank cells.

Conventions that are easy to get wrong:

- `logo` is a path under `public/`, e.g. `/icons/technologies/flac.svg`.
- `streaming` is an array of service names that must match the icon filenames in
  `public/icons/services/` (case-insensitive, hyphenated: `Amazon-Music`).
- `compression` is free text, but only `Lossy` (lower-cased) turns the pill
  red. The values in use are `Lossless`, `Lossy` and `Uncompressed` —
  uncompressed is deliberately not called lossless. Keep it to one word: a
  format that varies by carrier takes the value it is actually distributed
  as, and the description explains the nuance (see Dolby Atmos).
- `highres` means the format is *commonly distributed* as high-resolution
  audio (lossless, 24-bit, 88.2 kHz or above) — not merely that it could hold
  such a file. Monkey's Audio is lossless and 24/192-capable but `false`,
  because nobody sells hi-res in it. MQA is `false` because it is lossy, and
  Dolby Atmos because what streams is lossy E-AC-3 JOC at 48 kHz.
- `audiophileLevel` is an emoji, used as a rough cost/snobbery rating.
- `draft: true` hides a format from the home page in production builds only.

To add a format: drop an `.mdx` file in `src/content/formats/`, add its logo to
`public/icons/technologies/`, and it appears in the table and gets its own page.

## Gotchas

- `src/content/formats/config.ts` is a leftover from the Astro 4 content
  collections API. It is dead code — the live schema is `src/content.config.ts`,
  and the two have drifted (`highres` is a boolean in the real one, a string in
  the stale one). Don't edit the dead file.
- `@astrojs/rss` is installed but not wired up. `@astrojs/sitemap` is, and
  `site` in `astro.config.mjs` points at the real URL, so canonical URLs and
  the sitemap are correct.
- `AudioTable` is `client:idle`, so the whole table ships as JS. Keep it light.
- After upgrading Astro/React, clear the stale Vite prebundle or the island
  dies at hydration with `jsxDEV is not a function` (server HTML renders, then
  the table vanishes): `rm -rf node_modules/.vite .astro` and restart dev.
- The colour scheme is `light-dark()` throughout, which needs `color-scheme`
  set on the root element. A colour added as a bare hex will not follow the
  theme; a filter or any other non-colour that has to differ per scheme cannot
  use `light-dark()` at all, and goes in the `[data-theme]` pair below the
  token block.

## Style

Prettier config (`.prettierrc`): 2 spaces, double quotes, semicolons, no
trailing commas. Format on save is set up for `.astro`, `.css` and `.tsx` in
`.vscode/settings.json`. Existing files are inconsistent about quotes — match
the file you're editing rather than reformatting it wholesale.
