import { expect, it } from "vitest";
import { formatContext, isFreeModel, providerLabel } from "../../src/lib/providers";

it("formats provider labels and falls back safely", () => {
  expect(providerLabel("openrouter")).toBe("OpenRouter");
  expect(providerLabel("opencode")).toBe("OpenCode Zen");
  expect(providerLabel("gemini")).toBe("Google Gemini");
  expect(providerLabel("custom")).toBe("Custom API");
  expect(providerLabel(undefined)).toBe("OpenAI");
  expect(providerLabel("unknown")).toBe("OpenAI");
});

it("detects free model IDs accurately", () => {
  expect(isFreeModel("openrouter", "google/gemma-4-31b-it:free")).toBe(true);
  expect(isFreeModel("opencode", "deepseek-v4.1-flash-free")).toBe(true);
  expect(isFreeModel("opencode", "big-pickle")).toBe(true);
  expect(isFreeModel("openai", "gpt-4.1-mini")).toBe(false);
  expect(isFreeModel("openrouter", "anthropic/claude-sonnet-4")).toBe(false);
  expect(isFreeModel("openrouter", "big-pickle")).toBe(false);
});

it("formats context window sizes concisely", () => {
  expect(formatContext(1_048_576)).toBe("1M");
  expect(formatContext(262_144)).toBe("262k");
  expect(formatContext(200_000)).toBe("200k");
  expect(formatContext(0)).toBe("");
});
