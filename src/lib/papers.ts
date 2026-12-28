import raw from "../../data/extensions.txt?raw";
import { passage } from "./reading";
export type Item = {
  prompt: string;
  key: string;
  options: string[];
  source: number;
  kind: string;
};
export function question(raw: string, key: string, source: number): Item {
  const [prompt, ...options] = raw.replace("T/F/NG · ", "").split("~");
  const kind = options.length
    ? "Choose one letter"
    : ["True", "False"].includes(key)
      ? "True / False / Not Given"
      : ["Yes", "No"].includes(key)
        ? "Yes / No / Not Given"
        : key === "Not Given"
          ? prompt.includes("writer") || prompt.includes("author")
            ? "Yes / No / Not Given"
            : "True / False / Not Given"
          : prompt.startsWith("Which paragraph")
            ? "Match paragraph"
            : "One word only";
  return {
    prompt,
    key,
    source,
    kind,
    options: options.length
      ? options
      : kind.includes("/")
        ? kind.split(" / ")
        : kind.startsWith("Match")
          ? "ABCDEFGH".split("")
          : [],
  };
}
export const papers = raw
  .trim()
  .split(/\r?\n#\r?\n/)
  .map((part, i) => {
    const lines = part.trim().split(/\r?\n/);
    const { title, paragraphs, q } = passage(i);
    paragraphs.push(...lines.splice(0, 4));
    const items = q.slice(0, 6).map(([p, a, n]) => question(p, a, n));
    for (const line of lines) {
      const [section, p, a] = line.split("|");
      items.push(question(p, a, section.charCodeAt(0) - 65));
    }
    return { title, paragraphs, items };
  });
export function match(v: string, key: string) {
  const norm = (x: string) =>
    String(x || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/’/g, "'");
  return key.split("/").some((k) => norm(v) === norm(k));
}
