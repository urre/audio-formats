import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import {
  AUTHOR,
  OG_HEIGHT,
  OG_WIDTH,
  SITE_TITLE,
  SITE_TAGLINE
} from "../../consts";

/**
 * Social cards, rendered to PNG at build time. Satori lays out a subset of
 * flexbox and hands back SVG; resvg rasterises it. Both run only during
 * `astro build`, so nothing here ships to the browser.
 *
 * Satori needs real font data, so Inter comes from @fontsource rather than a
 * system font: the build has to produce identical output locally and on the
 * deploy runner. Note it reads .woff, not .woff2.
 */
const fontDir = join(
  process.cwd(),
  "node_modules",
  "@fontsource",
  "inter",
  "files"
);

const fonts = [
  {
    name: "Inter",
    data: readFileSync(join(fontDir, "inter-latin-400-normal.woff")),
    weight: 400 as const,
    style: "normal" as const
  },
  {
    name: "Inter",
    data: readFileSync(join(fontDir, "inter-latin-700-normal.woff")),
    weight: 700 as const,
    style: "normal" as const
  }
];

const INK = "#212529";
const MUTED = "#868e96";
const PAPER = "#f8f9fa";
const LOSSLESS = "#2f9e44";
const LOSSY = "#e03131";

/** Satori takes React-ish element objects; building them by hand keeps this
 *  file plain TypeScript with no JSX pragma or React in the build path. */
const h = (type: string, style: Record<string, unknown>, children?: unknown) =>
  ({ type, props: { style, children } }) as const;

interface CardInput {
  title: string;
  description: string;
  accent: string;
  facts: string[];
}

const card = ({ title, description, accent, facts }: CardInput) =>
  h(
    "div",
    {
      width: "100%",
      height: "100%",
      display: "flex",
      backgroundColor: PAPER,
      fontFamily: "Inter"
    },
    [
      // Accent spine: green for lossless, red for lossy, grey elsewhere.
      h("div", { width: 20, height: "100%", backgroundColor: accent }),
      h(
        "div",
        {
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "68px 72px",
          flex: 1
        },
        [
          h(
            "div",
            { display: "flex", flexDirection: "column" },
            [
              h(
                "div",
                {
                  fontSize: 88,
                  fontWeight: 700,
                  color: INK,
                  lineHeight: 1.1,
                  marginBottom: 24
                },
                title
              ),
              h(
                "div",
                {
                  fontSize: 32,
                  color: MUTED,
                  lineHeight: 1.4,
                  // Satori has no line-clamp, so the text is trimmed upstream.
                  maxWidth: 940
                },
                description
              )
            ]
          ),
          h(
            "div",
            {
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between"
            },
            [
              h(
                "div",
                { display: "flex", gap: 12 },
                facts.map((fact) =>
                  h(
                    "div",
                    {
                      display: "flex",
                      fontSize: 24,
                      color: INK,
                      backgroundColor: "#e9ecef",
                      borderRadius: 999,
                      padding: "10px 22px"
                    },
                    fact
                  )
                )
              ),
              h(
                "div",
                { display: "flex", fontSize: 26, color: MUTED },
                SITE_TITLE
              )
            ]
          )
        ]
      )
    ]
  );

/** Trim to a whole word so the card never ends mid-word. */
const clamp = (text: string, max: number) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,.;:]$/, "") + "…";
};

export async function getStaticPaths() {
  const formats = await getCollection("formats", ({ data }) =>
    import.meta.env.PROD ? data.draft !== true : true
  );

  const accentFor = (compression?: string) => {
    const value = (compression ?? "").toLowerCase();
    if (value === "lossy") return LOSSY;
    if (value.includes("lossless") || value.includes("uncompressed"))
      return LOSSLESS;
    return MUTED;
  };

  return [
    {
      params: { slug: "index" },
      props: {
        title: SITE_TITLE,
        description: SITE_TAGLINE,
        accent: INK,
        facts: [`${formats.length} formats`, "Lossless & lossy"]
      }
    },
    {
      params: { slug: "about" },
      props: {
        title: "About",
        description: SITE_TAGLINE,
        accent: INK,
        facts: [AUTHOR.name]
      }
    },
    ...formats.map((format) => ({
      params: { slug: format.id },
      props: {
        title: format.data.title,
        description: clamp(format.data.description, 180),
        accent: accentFor(format.data.compression),
        facts: [
          format.data.compression,
          format.data.highres ? "High-res" : null
        ].filter(Boolean) as string[]
      }
    }))
  ];
}

export const GET: APIRoute = async ({ props }) => {
  const svg = await satori(card(props as unknown as CardInput) as never, {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts
  });

  const png = new Resvg(svg, {
    fitTo: { mode: "width", value: OG_WIDTH }
  })
    .render()
    .asPng();

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable"
    }
  });
};
