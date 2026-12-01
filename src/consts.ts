// Place any global data in this file.
// You can import this data from anywhere in your site by using the `import` keyword.

export const SITE_TITLE = "Audio formats";
export const SITE_DESCRIPTION = "From lossy to lossless";

/** Longer form, used for structured data and the social card on the home page. */
export const SITE_TAGLINE =
  "A reference table of digital audio formats — FLAC, MP3, DSD, MQA and more — compared on sample frequency, bit depth, bit rate, compression and streaming availability.";

export const SITE_URL = "https://audio-and-formats.vercel.app";
export const SITE_LOCALE = "en";
export const SITE_LANG = "en_US";

export const AUTHOR = {
  name: "Urban Sandén",
  url: "https://urre.me"
};

/** Social card dimensions. Also written into the og:image:width/height tags. */
export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

/** The generated card for a given page path, e.g. "/flac/" -> "/og/flac.png". */
export const ogImageFor = (slug: string) =>
  `/og/${slug === "" || slug === "/" ? "index" : slug.replace(/^\/|\/$/g, "")}.png`;
