export type ChatRole = "user" | "assistant";

/** Prior turns sent with a follow-up so search + LLM keep context. */
export type ChatHistoryTurn = {
  role: ChatRole;
  content: string;
};

export type Citation = {
  title: string;
  url: string;
  snippet?: string;
  /** YouTube channel / uploader name when the source is a video. */
  channel?: string;
};

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  citations?: Citation[];
  rewrittenQuery?: string;
  demo?: boolean;
  disclaimer?: string;
};

export type SearchHit = {
  title: string;
  url: string;
  snippet: string;
  score?: number;
  /** YouTube channel / uploader name when available from search or oEmbed. */
  channel?: string;
};

export type ProviderStatus = {
  demoMode: boolean;
  llm: "gemini" | "openai" | "none";
  search: "tavily" | "serper" | "bing" | "brave" | "none";
  missing: string[];
};

export type ChatApiSuccess = {
  ok: true;
  answer: string;
  citations: Citation[];
  rewrittenQuery: string;
  demo: boolean;
  disclaimer: string | null;
  status: ProviderStatus;
};

export type ChatApiError = {
  ok: false;
  error: string;
  status: ProviderStatus;
};

export type ChatApiResponse = ChatApiSuccess | ChatApiError;
