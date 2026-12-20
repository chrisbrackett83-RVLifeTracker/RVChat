import type { Citation } from "./types";
import { isYouTubeUrl } from "./youtube";
import { safeHttpUrl } from "./urls";

const INLINE_TITLE_MAX = 64;

const SITE_NAMES: Record<string, string> = {
  "suburbanmfg.com": "Suburban",
  "dometic.com": "Dometic",
  "irv2.com": "iRV2",
  "airforums.com": "Air Forums",
  "lci1.com": "Lippert",
  "recreation.gov": "Recreation.gov",
  "youtube.com": "YouTube",
  "forestriverinc.com": "Forest River",
  "granddesignrv.com": "Grand Design",
  "jayco.com": "Jayco",
  "winnebago.com": "Winnebago",
  "airstream.com": "Airstream",
};

/** Collect 1-based citation numbers referenced as [n] in answer text. */
export function citedIndexes(answer: string): Set<number> {
  const used = new Set<number>();
  const re = /\[([0-9]+)\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(answer)) !== null) {
    const n = Number(m[1]);
    if (n >= 1) used.add(n);
  }
  return used;
}

/** Drop a trailing LLM "Sources:" / "Source:" block — the UI renders its own list. */
export function stripTrailingSourcesSection(answer: string): string {
  const trimmed = answer.trim();
  const match = trimmed.match(/\n+(?:#{1,3}\s*)?(?:\*\*)?Sources?:?(?:\*\*)?\s*\n[\s\S]*$/i);
  if (!match || match.index === undefined) return trimmed;
  // Only strip if it looks like a citation list ([n] …)
  const block = match[0];
  if (!/\[[0-9]+\]/.test(block)) return trimmed;
  return trimmed.slice(0, match.index).trimEnd();
}

/** Footer rows: sources referenced in the answer body. */
export function displayCitations(
  answer: string,
  citations: Citation[],
): { index: number; citation: Citation }[] {
  const used = citedIndexes(answer);
  const rows: { index: number; citation: Citation }[] = [];
  citations.forEach((c, i) => {
    const n = i + 1;
    if (used.has(n)) rows.push({ index: n, citation: c });
  });
  return rows;
}

/** Hostname without leading www, used as a short site label. */
export function citationSiteLabel(url: string): string {
  const href = safeHttpUrl(url);
  if (!href) return url;
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return href.replace(/^https?:\/\//, "");
  }
}

/** Publisher / website name for Google-style answer citations. */
export function citationSiteName(url: string): string {
  const host = citationSiteLabel(url).toLowerCase();
  if (SITE_NAMES[host]) return SITE_NAMES[host]!;
  for (const [domain, name] of Object.entries(SITE_NAMES)) {
    if (host === domain || host.endsWith(`.${domain}`)) return name;
  }
  const base = host.split(".").filter(Boolean)[0] || host;
  if (!base) return host;
  return base
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/** Favicon for a citation host. Google’s icon endpoint is reliable enough for UI. */
export function citationFaviconUrl(url: string): string | null {
  const href = safeHttpUrl(url);
  if (!href) return null;
  const host = citationSiteLabel(url);
  if (!host || host.includes("/") || host.includes(" ")) return null;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=32`;
}

function looksLikeUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

function shortenTitle(title: string, max = INLINE_TITLE_MAX): string {
  const t = title.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, Math.max(1, max - 1)).trimEnd()}…`;
}

export type CitationView = {
  youtube: boolean;
  channel?: string;
  /** Website / publisher name shown on the answer line. */
  siteName: string;
  /** Short video or page title for the answer line. */
  shortLabel: string;
  /** Full title for the footer. */
  title: string;
  href: string | null;
  /** Hostname shown in place of the full URL (mygrandrv.com). */
  siteHost: string;
  /** Site favicon URL, when a host can be derived. */
  faviconUrl: string | null;
  snippet?: string;
};

/** Display pieces for inline (Google-style) vs footer (complete) source rows. */
export function citationView(citation: Citation): CitationView {
  const href = safeHttpUrl(citation.url);
  const youtube = isYouTubeUrl(citation.url);
  const channel = youtube ? citation.channel?.trim() || undefined : undefined;
  const siteHost = citationSiteLabel(citation.url);
  const rawTitle = citation.title?.trim() || "";
  const title =
    rawTitle && !looksLikeUrl(rawTitle) ? rawTitle : siteHost || rawTitle || "Source";
  const siteName = youtube ? channel || "YouTube" : citationSiteName(citation.url);

  return {
    youtube,
    channel,
    siteName,
    shortLabel: youtube ? shortenTitle(title) : siteName,
    title,
    href,
    siteHost,
    faviconUrl: citationFaviconUrl(citation.url),
    snippet: citation.snippet?.trim() || undefined,
  };
}
