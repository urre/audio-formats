import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { SITE_TITLE, SITE_TAGLINE, SITE_URL, AUTHOR } from "../consts";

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
          field("High-res capable", d.highres ? "Yes" : "No"),
          field("File extensions", d.fileFormats?.join(", ")),
          field(
            "Streaming services",
            d.streaming?.length ? d.streaming.join(", ") : "None"
          )
        ].filter(Boolean),
        ""
      ];
    }),
    "## Notes",
    "",
    "- `High-res capable` describes what the format can carry, not what a given",
    "  release or streaming tier actually delivers.",
    "- Streaming availability changes often; figures reflect the last update above.",
    ""
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  });
};
