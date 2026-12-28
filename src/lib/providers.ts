export const PROVIDER_LABELS: Record<string, string> = {
  openai: "OpenAI",
  gemini: "Google Gemini",
  openrouter: "OpenRouter",
  opencode: "OpenCode Zen",
  custom: "Custom API",
};

export const DEFAULT_MODELS: Record<string, string> = {
  openai: "gpt-4.1-mini",
  gemini: "gemini-2.5-flash",
  openrouter: "google/gemma-4-31b-it:free",
  opencode: "deepseek-v4.1-flash-free",
  custom: "",
};

export function providerLabel(provider?: string): string {
  return PROVIDER_LABELS[provider || "openai"] || "OpenAI";
}

export function isFreeModel(provider?: string, model?: string): boolean {
  const id = (model || "").trim().toLowerCase();
  if (!id) return false;
  if (id.endsWith(":free") || id.endsWith("-free")) return true;
  return (provider || "") === "opencode" && id === "big-pickle";
}

export function formatContext(context?: number): string {
  if (!context || context <= 0) return "";
  if (context >= 1_000_000) return `${Math.round(context / 100_000) / 10}M`;
  if (context >= 1000) return `${Math.round(context / 1000)}k`;
  return String(context);
}
