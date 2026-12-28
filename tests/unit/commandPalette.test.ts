import { expect, it } from "vitest";
import { CommandItem, filterCommands } from "../../src/components/CommandPalette";

const sample: CommandItem[] = [
  { id: "1", title: "Writing", subtitle: "Task 1 & Task 2", badge: "Page", keywords: "essay رایتینگ", run: () => {} },
  { id: "2", title: "Present simple", subtitle: "حال ساده", badge: "Lesson 2", keywords: "grammar", run: () => {} },
  { id: "3", title: "Settings", subtitle: "تنظیمات و API", badge: "Page", keywords: "theme backup", run: () => {} },
  ...Array.from({ length: 15 }, (_, i) => ({
    id: "x" + i,
    title: "Topic " + i,
    subtitle: "مبحث " + i,
    badge: "Grammar",
    run: () => {},
  })),
];

it("filters by English and Persian substrings", () => {
  expect(filterCommands(sample, "writing").map((x) => x.id)).toEqual(["1"]);
  expect(filterCommands(sample, "رایتینگ").map((x) => x.id)).toEqual(["1"]);
  expect(filterCommands(sample, "حال ساده").map((x) => x.id)).toEqual(["2"]);
  expect(filterCommands(sample, "THEME").map((x) => x.id)).toEqual(["3"]);
});

it("caps results to the requested limit including on empty query", () => {
  expect(filterCommands(sample, "")).toHaveLength(12);
  expect(filterCommands(sample, "", 5)).toHaveLength(5);
  expect(filterCommands(sample, "topic")).toHaveLength(12);
  expect(filterCommands(sample, "no-such-item-xyz")).toEqual([]);
});
