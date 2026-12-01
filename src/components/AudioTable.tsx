import React, { useMemo, useState } from "react";

interface AudioFormatData {
  title: string;
  description: string;
  logo?: string;
  highres: boolean;
  sampleFrequency: string;
  bitDepth: string;
  bitRate: string;
  compression: "Lossless" | "Lossy" | string;
  streaming?: string[];
  fileFormats: string[];
  audiophileLevel: string;
}

interface AudioFormatPost {
  /** Collection entry id, which is also the page slug: "flac" -> /flac/ */
  id: string;
  data: AudioFormatData;
}

interface AudioTableProps {
  posts: AudioFormatPost[];
}

type SortField =
  | "title"
  | "sampleFrequency"
  | "bitDepth"
  | "bitRate"
  | "compression";
type SortOrder = "asc" | "desc";

/** Where each service icon links. Keys match the `streaming` values in the
 *  format frontmatter, which also name the icon files. */
const SERVICE_URLS: Record<string, string> = {
  apple: "https://music.apple.com",
  spotify: "https://open.spotify.com",
  tidal: "https://tidal.com",
  qobuz: "https://www.qobuz.com",
  deezer: "https://www.deezer.com",
  "amazon-music": "https://music.amazon.com",
  "youtube-music": "https://music.youtube.com",
  pandora: "https://www.pandora.com"
};

/** "Amazon-Music" is an icon filename, not a brand name. */
const serviceLabel = (stream: string) => stream.replace(/-/g, " ");

const SORT_FIELDS: { field: SortField; label: string }[] = [
  { field: "title", label: "Name" },
  { field: "sampleFrequency", label: "Sample frequency" },
  { field: "bitDepth", label: "Bit depth" },
  { field: "bitRate", label: "Bit rate" },
  { field: "compression", label: "Compression" }
];

/** Shown where a format is not high-res, so the column reads as an answer
 *  rather than an empty cell. Inline so it costs no request and cannot shift. */
const NotHighRes = () => (
  <svg
    className="no-highres"
    viewBox="0 0 24 24"
    width={20}
    height={20}
    role="img"
    aria-label="Not high-res"
  >
    <title>Not high-res</title>
    <circle
      cx="12"
      cy="12"
      r="9"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    />
    <line
      x1="6.3"
      y1="17.7"
      x2="17.7"
      y2="6.3"
      stroke="currentColor"
      strokeWidth="2"
    />
  </svg>
);

// The leading number of a free-text value, e.g. "1,411 kbps (16-bit)" -> 1411.
// Thousands separators are stripped first: parseFloat stops at the comma, which
// made every "1,411 kbps" sort as 1.
const firstNumber = (value: string): number => {
  const match = value.replace(/,/g, "").match(/[\d.]+/);
  return match ? parseFloat(match[0]) : 0;
};

const SortButton: React.FC<{
  field: SortField;
  children: React.ReactNode;
  sortField: SortField;
  sortOrder: SortOrder;
  onSort: (field: SortField) => void;
}> = ({ field, children, sortField, sortOrder, onSort }) => (
  <button onClick={() => onSort(field)}>
    {children}
    {sortField === field && (sortOrder === "asc" ? <> ↑</> : <>↓</>)}
  </button>
);

const AudioTable: React.FC<AudioTableProps> = ({ posts = [] }) => {
  const [sortField, setSortField] = useState<SortField>("title");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const sortedPosts = useMemo(() => {
    return [...posts].sort((a, b) => {
      let aValue: string | number = "";
      let bValue: string | number = "";

      switch (sortField) {
        case "title":
          aValue = a.data.title.toLowerCase();
          bValue = b.data.title.toLowerCase();
          break;
        case "sampleFrequency":
          aValue = firstNumber(a.data.sampleFrequency);
          bValue = firstNumber(b.data.sampleFrequency);
          break;
        case "bitDepth":
          aValue = firstNumber(a.data.bitDepth);
          bValue = firstNumber(b.data.bitDepth);
          break;
        case "bitRate":
          aValue = firstNumber(a.data.bitRate);
          bValue = firstNumber(b.data.bitRate);
          break;
        case "compression":
          aValue = a.data.compression.toLowerCase();
          bValue = b.data.compression.toLowerCase();
          break;
        default:
          aValue = "";
          bValue = "";
      }

      if (typeof aValue === "string" && typeof bValue === "string") {
        return sortOrder === "asc"
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      } else {
        return sortOrder === "asc"
          ? (aValue as number) - (bValue as number)
          : (bValue as number) - (aValue as number);
      }
    });
  }, [posts, sortField, sortOrder]);

  const getCompressionStyle = (compression: string) => {
    // Styles removed
    return "";
  };

  return (
    <div className="table-wrapper">
      <div className="sort-bar">
        <label htmlFor="sort-field">Sort by</label>
        <select
          id="sort-field"
          value={sortField}
          onChange={(event) => setSortField(event.target.value as SortField)}
        >
          {SORT_FIELDS.map(({ field, label }) => (
            <option key={field} value={field}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="sort-direction"
          onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
          aria-label={
            sortOrder === "asc" ? "Sorted ascending" : "Sorted descending"
          }
        >
          {sortOrder === "asc" ? "↑" : "↓"}
        </button>
      </div>

      <table>
        <thead>
          <tr>
            <th aria-label="Logo">Logo</th>
            <th>
              <SortButton
                field="title"
                sortField={sortField}
                sortOrder={sortOrder}
                onSort={handleSort}
              >
                Name
              </SortButton>
            </th>
            <th>Description</th>
            <th>High-res</th>
            <th>
              <SortButton
                field="sampleFrequency"
                sortField={sortField}
                sortOrder={sortOrder}
                onSort={handleSort}
              >
                Sample frequency
              </SortButton>
            </th>
            <th>
              <SortButton
                field="bitDepth"
                sortField={sortField}
                sortOrder={sortOrder}
                onSort={handleSort}
              >
                Bit depth
              </SortButton>
            </th>
            <th>
              <SortButton
                field="bitRate"
                sortField={sortField}
                sortOrder={sortOrder}
                onSort={handleSort}
              >
                Bit rate
              </SortButton>
            </th>
            <th>
              <SortButton
                field="compression"
                sortField={sortField}
                sortOrder={sortOrder}
                onSort={handleSort}
              >
                Compression
              </SortButton>
            </th>
            <th scope="col" aria-label="Streaming services">
              Streaming
            </th>
          </tr>
        </thead>

        <tbody>
          {sortedPosts.map((post, index) => (
            <tr key={post.data.title}>
              <td data-label="Logo" aria-label="Logo">
                <img
                  src={post.data.logo || "/placeholder.svg"}
                  alt={`${post.data.title} logo`}
                  title={`${post.data.title} logo`}
                  width={68}
                  height={44}
                  decoding="async"
                  loading={index < 6 ? "eager" : "lazy"}
                />
              </td>
              <td data-label="Name">
                <a className="format-link" href={`/${post.id}/`}>
                  {post.data.title}
                </a>
              </td>
              <td data-label="Description">{post.data.description}</td>
              <td data-label="High-res" aria-label="High-res">
                {post.data.highres ? (
                  <img
                    src="/icons/technologies/highres.svg"
                    alt="High-Res Audio"
                    title="High-Res Audio"
                    width={206}
                    height={208}
                    decoding="async"
                    loading={index < 6 ? "eager" : "lazy"}
                  />
                ) : (
                  <NotHighRes />
                )}
              </td>
              <td data-label="Sample frequency">{post.data.sampleFrequency}</td>
              <td data-label="Bit depth">{post.data.bitDepth}</td>
              <td data-label="Bit rate">{post.data.bitRate}</td>
              <td data-label="Compression">
                <span>
                  <span
                    className={`pill ${
                      post.data.compression.toLowerCase() === "lossy"
                        ? "pill-danger"
                        : ""
                    }`}
                  >
                    {post.data.compression}
                  </span>
                </span>
              </td>
              <td data-label="Streaming" aria-label="Streaming services">
                {post.data.streaming && post.data.streaming.length > 0 ? (
                  <div>
                    {post.data.streaming.map((stream) => {
                      const href = SERVICE_URLS[stream.toLowerCase()];
                      const icon = (
                        <>
                          <img
                            src={`/icons/services/${stream.toLowerCase()}.svg`}
                            alt=""
                            width={28}
                            height={28}
                            decoding="async"
                            loading={index < 6 ? "eager" : "lazy"}
                          />
                          <span>{serviceLabel(stream)}</span>
                        </>
                      );

                      return (
                        <div key={stream}>
                          {href ? (
                            <a
                              className="service-link"
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`${post.data.title} on ${serviceLabel(
                                stream
                              )}`}
                            >
                              {icon}
                            </a>
                          ) : (
                            <span className="service-link">{icon}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <span className="no-streaming">Not streamed</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AudioTable;
