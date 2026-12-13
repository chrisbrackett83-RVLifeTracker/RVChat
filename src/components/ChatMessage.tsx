"use client";

import { displayCitations } from "@/lib/citations";
import type { ChatMessage as Msg, Citation } from "@/lib/types";
import { safeHttpUrl } from "@/lib/urls";
import { isYouTubeUrl } from "@/lib/youtube";
import { SimpleMarkdown } from "./SimpleMarkdown";

export function ChatMessageView({ message }: { message: Msg }) {
  const isUser = message.role === "user";
  const usedCitations = isUser
    ? []
    : displayCitations(message.content, message.citations || []);

  return (
    <article
      className="animate-rise"
      style={{
        alignSelf: isUser ? "flex-end" : "flex-start",
        maxWidth: isUser ? "min(92%, 34rem)" : "min(100%, 42rem)",
        width: isUser ? "auto" : "100%",
      }}
    >
      <div
        style={{
          padding: isUser ? "0.85rem 1.05rem" : "0",
          borderRadius: isUser ? "1rem 1rem 0.35rem 1rem" : 0,
          background: isUser ? "var(--brand-600)" : "transparent",
          color: isUser ? "#fff" : "var(--ink)",
          boxShadow: isUser
            ? "0 10px 15px -3px rgb(37 99 235 / 0.25)"
            : "none",
        }}
      >
        {!isUser && message.demo && (
          <p
            style={{
              margin: "0 0 0.65rem",
              fontSize: "0.75rem",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "var(--ink-soft)",
              opacity: 0.75,
            }}
          >
            Demo mode sample
          </p>
        )}
        {!isUser && message.rewrittenQuery && (
          <p
            style={{
              margin: "0 0 0.75rem",
              fontSize: "0.82rem",
              color: "var(--ink-soft)",
              lineHeight: 1.45,
            }}
          >
            Searched as: <em>{message.rewrittenQuery}</em>
          </p>
        )}
        <div
          style={{
            whiteSpace: "pre-wrap",
            lineHeight: 1.55,
            fontSize: isUser ? "0.98rem" : "1.02rem",
          }}
        >
          {isUser ? (
            message.content
          ) : (
            <SimpleMarkdown
              text={message.content}
              citations={message.citations}
            />
          )}
        </div>
        {!isUser && message.disclaimer && (
          <p
            style={{
              margin: "1rem 0 0",
              padding: "0.75rem 0 0",
              borderTop: "1px solid var(--line)",
              fontSize: "0.86rem",
              color: "var(--ink-soft)",
              lineHeight: 1.45,
            }}
          >
            {message.disclaimer}
          </p>
        )}
        {!isUser && usedCitations.length > 0 && (
          <ul
            style={{
              listStyle: "none",
              margin: "1rem 0 0",
              padding: "0.85rem 0 0",
              borderTop: "1px solid var(--line)",
              display: "grid",
              gap: "0.45rem",
            }}
          >
            {usedCitations.map(({ index, citation: c }) => (
              <li
                key={(safeHttpUrl(c.url) || c.url) + index}
                style={{
                  fontSize: "0.84rem",
                  lineHeight: 1.45,
                  color: "var(--ink-soft)",
                }}
              >
                <SourceRow index={index} citation={c} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

function SourceRow({
  index,
  citation: c,
}: {
  index: number;
  citation: Citation;
}) {
  const href = safeHttpUrl(c.url);
  const youtube = isYouTubeUrl(c.url);

  if (youtube && href) {
    const channel = c.channel?.trim();
    return (
      <>
        <span style={{ fontWeight: 650, color: "var(--pine)" }}>
          [{index}]
        </span>{" "}
        {channel ? (
          <>
            <span style={{ fontWeight: 600, color: "var(--ink)" }}>
              {channel}
            </span>
            <span aria-hidden="true"> · </span>
          </>
        ) : null}
        <span>{c.title}</span>
        <span aria-hidden="true"> · </span>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            color: "var(--brand-700)",
            fontWeight: 600,
            wordBreak: "break-all",
          }}
        >
          {href.replace(/^https?:\/\//, "")}
        </a>
      </>
    );
  }

  return (
    <>
      <span style={{ fontWeight: 650, color: "var(--pine)" }}>[{index}]</span>{" "}
      {c.title}
    </>
  );
}
