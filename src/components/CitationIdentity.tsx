"use client";

import { useState, type CSSProperties } from "react";
import { citationView } from "@/lib/citations";
import type { Citation } from "@/lib/types";

const chipStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.3em",
  padding: "0.08em 0.4em",
  borderRadius: "0.4em",
  background: "var(--brand-100)",
  color: "var(--brand-700)",
  fontWeight: 650,
  fontSize: "0.86em",
  lineHeight: 1.45,
  textDecoration: "none",
  boxDecorationBreak: "clone",
  WebkitBoxDecorationBreak: "clone",
  verticalAlign: "baseline",
};

const footerLinkStyle: CSSProperties = {
  color: "var(--brand-700)",
  fontWeight: 600,
  textDecoration: "none",
  display: "inline-flex",
  alignItems: "center",
  gap: "0.3em",
  verticalAlign: "baseline",
};

function SiteFavicon({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={14}
      height={14}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      style={{
        width: "0.9em",
        height: "0.9em",
        borderRadius: "0.15em",
        flexShrink: 0,
      }}
    />
  );
}

/** Clickable site host (mygrandrv.com) plus favicon when the icon loads. */
function SiteHostLink({
  href,
  host,
  faviconUrl,
}: {
  href: string;
  host: string;
  faviconUrl: string | null;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={host}
      style={footerLinkStyle}
    >
      {faviconUrl ? <SiteFavicon src={faviconUrl} /> : null}
      {host}
    </a>
  );
}

/**
 * Answer-line citation:
 * websites show favicon + hostname (mygrandrv.com); videos keep channel · video name.
 * The chip itself is the link. No footnote numbers and no full URL.
 */
export function InlineCitationIdentity({ citation }: { citation: Citation }) {
  const id = citationView(citation);
  const host = id.siteHost || id.siteName;
  const label = id.youtube
    ? [id.channel, id.shortLabel].filter(Boolean).join(" · ")
    : host;
  const favicon = !id.youtube && id.faviconUrl ? <SiteFavicon src={id.faviconUrl} /> : null;

  if (!id.href) {
    return (
      <span style={chipStyle}>
        {favicon}
        {label}
      </span>
    );
  }

  return (
    <a
      href={id.href}
      target="_blank"
      rel="noopener noreferrer"
      title={id.youtube ? `${id.siteName} · ${id.title}` : id.title}
      style={chipStyle}
    >
      {favicon}
      {label}
    </a>
  );
}

/**
 * Footer: site or channel, full title, favicon immediately beside the hostname, snippet.
 */
export function FooterCitationIdentity({ citation }: { citation: Citation }) {
  const id = citationView(citation);
  const host = id.siteHost || id.title;
  const titleRepeatsHost = id.title.toLowerCase() === host.toLowerCase();

  return (
    <span
      style={{
        display: "inline",
        fontSize: "0.84rem",
        lineHeight: 1.45,
      }}
    >
      <span style={{ fontWeight: 650, color: "var(--ink)" }}>{id.siteName}</span>
      {titleRepeatsHost ? null : (
        <>
          <span aria-hidden="true"> · </span>
          <span>{id.title}</span>
        </>
      )}
      {id.href ? (
        <>
          <span aria-hidden="true"> · </span>
          <SiteHostLink href={id.href} host={host} faviconUrl={id.faviconUrl} />
        </>
      ) : titleRepeatsHost ? (
        <>
          <span aria-hidden="true"> · </span>
          <span>{id.title}</span>
        </>
      ) : null}
      {id.snippet ? (
        <span
          style={{
            display: "block",
            marginTop: "0.15rem",
            color: "var(--ink-soft)",
            fontSize: "0.8rem",
          }}
        >
          {id.snippet}
        </span>
      ) : null}
    </span>
  );
}
