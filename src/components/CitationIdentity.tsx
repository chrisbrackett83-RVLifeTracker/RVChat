"use client";

import type { CSSProperties } from "react";
import { citationView } from "@/lib/citations";
import type { Citation } from "@/lib/types";

const chipStyle: CSSProperties = {
  display: "inline",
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
};

const footerLinkStyle: CSSProperties = {
  color: "var(--brand-700)",
  fontWeight: 600,
  wordBreak: "break-all",
};

/**
 * Answer-line citation, Google-style:
 * websites show the site name; videos show channel · video name.
 * The chip itself is the link. No footnote numbers.
 */
export function InlineCitationIdentity({ citation }: { citation: Citation }) {
  const id = citationView(citation);
  const label = id.youtube
    ? [id.channel, id.shortLabel].filter(Boolean).join(" · ")
    : id.siteName;

  if (!id.href) {
    return <span style={chipStyle}>{label}</span>;
  }

  return (
    <a
      href={id.href}
      target="_blank"
      rel="noopener noreferrer"
      title={id.youtube ? `${id.siteName} · ${id.title}` : id.title}
      style={chipStyle}
    >
      {label}
    </a>
  );
}

/**
 * Footer: finer source details (full title, full URL, snippet;
 * channel when the source is a video).
 */
export function FooterCitationIdentity({ citation }: { citation: Citation }) {
  const id = citationView(citation);
  return (
    <span
      style={{
        display: "inline",
        fontSize: "0.84rem",
        lineHeight: 1.45,
      }}
    >
      <span style={{ fontWeight: 650, color: "var(--ink)" }}>{id.siteName}</span>
      <span aria-hidden="true"> · </span>
      <span>{id.title}</span>
      {id.href ? (
        <>
          <span aria-hidden="true"> · </span>
          <a
            href={id.href}
            target="_blank"
            rel="noopener noreferrer"
            style={footerLinkStyle}
          >
            {id.href}
          </a>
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
