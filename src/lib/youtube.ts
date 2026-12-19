import { timeoutSignal } from "./fetchTimeout";
import type { SearchHit } from "./types";
import { safeHttpUrl } from "./urls";

const OEMBED_TIMEOUT_MS = 2_500;

/** True when the URL is a YouTube watch / short / embed / youtu.be link. */
export function isYouTubeUrl(raw: string | undefined | null): boolean {
  if (!raw) return false;
  try {
    const host = new URL(raw).hostname.replace(/^www\./, "").toLowerCase();
    return (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtu.be" ||
      host === "youtube-nocookie.com" ||
      host.endsWith(".youtube.com")
    );
  } catch {
    return false;
  }
}

/** Extract an 11-char video id from common YouTube URL shapes. */
export function youtubeVideoId(raw: string): string | null {
  try {
    const u = new URL(raw);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return isVideoId(id) ? id! : null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com" ||
      host.endsWith(".youtube.com")
    ) {
      const v = u.searchParams.get("v");
      if (isVideoId(v)) return v!;

      const parts = u.pathname.split("/").filter(Boolean);
      // /shorts/ID, /embed/ID, /live/ID, /v/ID, /watch/ID
      if (
        parts.length >= 2 &&
        ["shorts", "embed", "live", "v", "watch"].includes(parts[0]!)
      ) {
        const id = parts[1];
        if (isVideoId(id)) return id!;
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}

function isVideoId(id: string | null | undefined): boolean {
  return !!id && /^[\w-]{11}$/.test(id);
}

/** Prefer https://www.youtube.com/watch?v=ID when a video id is present. */
export function canonicalYouTubeUrl(raw: string): string {
  const safe = safeHttpUrl(raw);
  if (!safe) return raw;
  const id = youtubeVideoId(safe);
  if (id) return `https://www.youtube.com/watch?v=${id}`;
  return safe;
}

/** Strip common YouTube title noise (" - YouTube", etc.). */
export function cleanYouTubeTitle(title: string): string {
  return title
    .replace(/\s*[-|–—]\s*YouTube\s*$/i, "")
    .replace(/\s*\(\s*YouTube\s*\)\s*$/i, "")
    .trim();
}

/**
 * Pull channel name from search-engine title/snippet patterns when the API
 * did not provide an explicit channel field.
 */
export function inferYouTubeChannel(
  title: string,
  snippet: string,
): string | undefined {
  const cleanedTitle = cleanYouTubeTitle(title);

  // "Video Title - Channel Name" / "Video Title | Channel Name"
  const titleSep = cleanedTitle.match(
    /^(.+?)\s+[-|–—|]\s+(.+?)\s*$/,
  );
  if (titleSep) {
    const maybeChannel = titleSep[2]!.trim();
    // Prefer shorter trailing segment as channel when it looks like a name
    if (
      maybeChannel.length >= 2 &&
      maybeChannel.length <= 60 &&
      !/^https?:/i.test(maybeChannel) &&
      !/\b(how to|tutorial|review|guide|part\s+\d+)\b/i.test(maybeChannel)
    ) {
      // Only treat as channel when the left side looks like a real title
      if (titleSep[1]!.trim().length >= 8) {
        return maybeChannel;
      }
    }
  }

  const blob = `${cleanedTitle}\n${snippet}`;

  // Google-style: "Channel Name · …" or "Channel Name - …" at snippet start
  const lead = snippet
    .trim()
    .match(/^([^\n·•|]{2,60}?)\s*[·•|]\s+/);
  if (lead) {
    const name = lead[1]!.trim();
    if (name && !/^https?:/i.test(name) && !/^\d/.test(name)) return name;
  }

  // "by Channel Name" / "from Channel Name"
  const by = blob.match(
    /\b(?:by|from|channel)\s*[:\-]?\s*([A-Za-z0-9][\w .,&'@\-!]{1,55})/i,
  );
  if (by) {
    const name = by[1]!.trim().replace(/[.,;:]+$/, "");
    if (name.length >= 2) return name;
  }

  return undefined;
}

type OEmbed = {
  title?: string;
  author_name?: string;
};

async function fetchYouTubeOEmbed(
  url: string,
): Promise<OEmbed | null> {
  const canonical = canonicalYouTubeUrl(url);
  const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(canonical)}&format=json`;
  try {
    const res = await fetch(endpoint, {
      signal: timeoutSignal(OEMBED_TIMEOUT_MS),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    return (await res.json()) as OEmbed;
  } catch {
    return null;
  }
}

/**
 * Normalize a hit that points at YouTube: canonical URL, cleaned title,
 * and channel from explicit field, title/snippet heuristics, or oEmbed.
 */
export async function enrichYouTubeHit(hit: SearchHit): Promise<SearchHit> {
  if (!isYouTubeUrl(hit.url)) return hit;

  const url = canonicalYouTubeUrl(hit.url);
  let title = cleanYouTubeTitle(hit.title || url);
  let channel = hit.channel?.trim() || undefined;

  if (!channel) {
    channel = inferYouTubeChannel(title, hit.snippet || "");
  }

  // Prefer oEmbed for authoritative channel + title when still missing/weak
  const weakTitle =
    !title ||
    title === url ||
    /^https?:\/\//i.test(title) ||
    title.length < 8;

  if (!channel || weakTitle) {
    const oem = await fetchYouTubeOEmbed(url);
    if (oem?.author_name?.trim()) {
      channel = oem.author_name.trim();
    }
    if (oem?.title?.trim()) {
      title = cleanYouTubeTitle(oem.title.trim());
    }
  }

  // Drop trailing " - Channel" from title once channel is known
  if (channel) {
    const stripped = title.replace(
      new RegExp(
        `\\s+[-|–—|]\\s+${escapeRegExp(channel)}\\s*$`,
        "i",
      ),
      "",
    );
    if (stripped.length >= 8) title = stripped.trim();
  }

  return {
    ...hit,
    url,
    title: title || url,
    channel,
  };
}

/** Enrich every YouTube hit in parallel; leave other hits unchanged. */
export async function enrichYouTubeHits(hits: SearchHit[]): Promise<SearchHit[]> {
  return Promise.all(hits.map((h) => enrichYouTubeHit(h)));
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
