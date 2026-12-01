/**
 * Streaming services, shared by the comparison table and the single format
 * pages so the two cannot drift apart.
 *
 * Keys match the `streaming` values in the format frontmatter, lower-cased.
 * Those same values name the icon files in public/icons/services/.
 */
export const SERVICE_URLS: Record<string, string> = {
  "apple-music": "https://music.apple.com",
  spotify: "https://open.spotify.com",
  tidal: "https://tidal.com",
  qobuz: "https://www.qobuz.com",
  deezer: "https://www.deezer.com",
  "amazon-music": "https://music.amazon.com",
  "youtube-music": "https://music.youtube.com",
  pandora: "https://www.pandora.com"
};

/** "Amazon-Music" is an icon filename, not a brand name. */
export const serviceLabel = (stream: string) => stream.replace(/-/g, " ");

/** Where a service's icon lives. */
export const serviceIcon = (stream: string) =>
  `/icons/services/${stream.toLowerCase()}.svg`;

/** The service's own site, or undefined for one we have no link for. */
export const serviceUrl = (stream: string): string | undefined =>
  SERVICE_URLS[stream.toLowerCase()];
