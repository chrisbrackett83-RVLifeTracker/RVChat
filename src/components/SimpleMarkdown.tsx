"use client";

import type { ReactNode } from "react";
import type { Citation } from "@/lib/types";
import { safeHttpUrl } from "@/lib/urls";
import { InlineCitationIdentity } from "./CitationIdentity";

/**
 * Minimal inline markdown: **bold**, _italic_, and Google-style source chips.
 * Internal [n] markers from the model are replaced with the source name + link.
 */
export function SimpleMarkdown({
  text,
  citations,
}: {
  text: string;
  citations?: Citation[];
}) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, li) => (
        <span key={li}>
          {li > 0 && "\n"}
          {renderInline(line, citations)}
        </span>
      ))}
    </>
  );
}

function renderInline(line: string, citations?: Citation[]): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|_[^_]+_|\[[0-9]+\])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(line)) !== null) {
    if (m.index > last) nodes.push(line.slice(last, m.index));
    const token = m[0];
    if (token.startsWith("**")) {
      nodes.push(<strong key={`b${i++}`}>{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("_") && token.endsWith("_")) {
      nodes.push(<em key={`e${i++}`}>{token.slice(1, -1)}</em>);
    } else {
      const n = Number(token.slice(1, -1));
      const cite = citations?.[n - 1];
      const href = cite ? safeHttpUrl(cite.url) : null;
      if (cite && href) {
        const prev = nodes[nodes.length - 1];
        if (typeof prev === "object" && prev !== null) nodes.push(" ");
        nodes.push(
          <InlineCitationIdentity key={`c${i++}`} citation={cite} />,
        );
      }
      // Drop unmatched [n] markers so the answer never shows footnote numbers.
    }
    last = m.index + token.length;
  }
  if (last < line.length) nodes.push(line.slice(last));
  return nodes;
}
