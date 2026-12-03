import React, { useMemo, useState } from "react";
import { serviceIcon, serviceLabel, serviceUrl } from "../services";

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

/** Sort direction arrow. Rotated rather than redrawn, so the two states
 *  cannot drift apart and the flip can animate. */
const SortArrow: React.FC<{ order: SortOrder }> = ({ order }) => (
  <svg
    className="sort-arrow"
    data-order={order}
    viewBox="0 0 16 16"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M8 13.5V3.5M4.25 7.25 8 3.5l3.75 3.75"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Everything a row can be matched on, flattened into one string.
 *  The description is in here deliberately: it is where the detail that is not
 *  in any column lives, so "Super Audio CD" finds DSD and "Blu-ray" finds
 *  Dolby Atmos. */
const searchText = (data: AudioFormatData): string =>
  [
    data.title,
    data.description,
    data.compression,
    data.sampleFrequency,
    data.bitDepth,
    data.bitRate,
    // Typed either way, and neither spelling is in the data itself.
    data.highres ? "high-res hi-res" : "",
    ...(data.fileFormats ?? []),
    ...(data.streaming ?? []).map(serviceLabel)
  ]
    .join(" ")
    .toLowerCase();

const SearchIcon = () => (
  <svg
    className="filter-icon"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    aria-hidden="true"
    focusable="false"
  >
    <circle cx="7" cy="7" r="4.5" />
    <path d="m10.5 10.5 3 3" />
  </svg>
);

const ClearIcon = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
  </svg>
);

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
    {sortField === field && <SortArrow order={sortOrder} />}
  </button>
);

const AudioTable: React.FC<AudioTableProps> = ({ posts = [] }) => {
  const [sortField, setSortField] = useState<SortField>("title");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [query, setQuery] = useState("");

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

  /* Built once per data set rather than per keystroke. Thirteen rows would
     not notice either way, but this keeps the work off the typing path. */
  const haystacks = useMemo(() => {
    const map = new Map<string, string>();
    for (const post of posts) map.set(post.id, searchText(post.data));
    return map;
  }, [posts]);

  const needle = query.trim().toLowerCase();

  const visiblePosts = useMemo(() => {
    if (!needle) return sortedPosts;
    return sortedPosts.filter((post) => haystacks.get(post.id)?.includes(needle));
  }, [sortedPosts, haystacks, needle]);

  return (
    <>
      <div className="table-controls">
        <div className="table-filter">
          <div className="filter-field">
            <label className="visually-hidden" htmlFor="format-filter">
              Filter formats
            </label>
            <SearchIcon />
            <input
              id="format-filter"
              className="filter-input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setQuery("");
              }}
              placeholder="Filter by name, service or spec"
              autoComplete="off"
              spellCheck={false}
            />
            {query && (
              <button
                type="button"
                className="filter-clear"
                onClick={() => setQuery("")}
                aria-label="Clear filter"
              >
                <ClearIcon />
              </button>
            )}
          </div>

          {/* Polite rather than assertive: the count is worth hearing after
              typing stops, not interrupting every keystroke. */}
          <span className="filter-count" role="status" aria-live="polite">
            {needle ? `${visiblePosts.length} of ${posts.length}` : ""}
          </span>
        </div>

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
            <SortArrow order={sortOrder} />
          </button>
        </div>
      </div>

      <div className="table-wrapper">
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
            {visiblePosts.map((post, index) => (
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
                        const href = serviceUrl(stream);
                        const icon = (
                          <>
                            <img
                              src={serviceIcon(stream)}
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

            {visiblePosts.length === 0 && (
              <tr className="table-empty">
                <td colSpan={9}>No format matches {`“${query.trim()}”`}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default AudioTable;
