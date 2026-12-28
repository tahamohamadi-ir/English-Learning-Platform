import raw from "../../data/listening.txt?raw";
import stamps from "../../data/timings.json";
export const reservedAudio: number[] = [];
export const bank = raw
  .trim()
  .slice(1)
  .split(/\r?\n@/)
  .map((text, track) => {
    const [title, ...rows] = text.trim().split(/\r?\n/);
    const items = rows.map((row, i) => {
      const [instruction, key, quote] = row.split("|");
      const [prompt, ...options] = instruction.split("~");
      const kind = options.length
        ? "Choose one letter"
        : key.includes("/")
          ? "One word or a number"
          : "One word only";
      return {
        prompt,
        options,
        key,
        quote,
        kind,
        source: i,
        track,
        at: stamps[track][i],
      };
    });
    return { title, items, nums: [track] };
  });
export function listening(i: number, unused?: any) {
  return bank.slice(i * 4, i * 4 + 4);
}
