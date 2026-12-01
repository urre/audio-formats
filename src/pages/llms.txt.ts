import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { SITE_TITLE, SITE_TAGLINE, SITE_URL, AUTHOR } from "../consts";
import { serviceLabel } from "../services";

/**
 * /llms.txt — the generative-engine counterpart to robots.txt + sitemap.xml.
 * Answer engines that read a page's rendered HTML have to reconstruct the
 * comparison table from markup; this hands them the same facts as plain text,
 * generated from the collection so it cannot drift from the site.
 */
export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL(SITE_URL);
  const formats = await getCollection("formats", ({ data }) =>
    import.meta.env.PROD ? data.draft !== true : true
  );

  formats.sort((a, b) => a.data.title.localeCompare(b.data.title));

  const field = (label: string, value?: string) =>
    value ? `- ${label}: ${value}` : null;

  const body = [
    `# ${SITE_TITLE}`,
    "",
    `> ${SITE_TAGLINE}`,
    "",
    `Maintained by ${AUTHOR.name} (${AUTHOR.url}). Last generated ${new Date()
      .toISOString()
      .slice(0, 10)}.`,
    "",
    "## Formats",
    "",
    ...formats.flatMap((format) => {
      const d = format.data;
      return [
        `### ${d.title}`,
        `${new URL(`/${format.id}/`, base).href}`,
        "",
        d.description,
        "",
        ...[
          field("Compression", d.compression),
          field("Sample frequency", d.sampleFrequency),
          field("Bit depth", d.bitDepth),
          field("Bit rate", d.bitRate),
          field("High-res", d.highres ? "Yes" : "No"),
          field("File extensions", d.fileFormats?.join(", ")),
          field(
            "Streaming services",
            d.streaming?.length
              ? d.streaming.map(serviceLabel).join(", ")
              : "None"
          )
        ].filter(Boolean),
        ""
      ];
    }),
    "## Notes",
    "",
    "- `High-res` marks the formats commonly distributed as high-resolution",
    "  audio: lossless, 24-bit, 88.2 kHz or above. A format that can technically",
    "  hold such a file but is not sold that way, such as Monkey's Audio, is No.",
    "- MQA is No because it is lossy and never bit-perfect. Dolby Atmos is No",
    "  because streamed Atmos is lossy E-AC-3 JOC at 48 kHz; only Blu-ray",
    "  TrueHD carries a lossless mix.",
    "- Streaming availability changes often; figures reflect the last update above.",
    ""
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  });
};
