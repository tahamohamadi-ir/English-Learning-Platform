import { describe, expect, it } from "vitest";
import { chartRows, checkChart } from "../../src/lib/chartFacts";
import { writingModels } from "../../src/lib/writingModels";
import { mockWritingModels } from "../../src/lib/mockWritingModels";

const wordCount = (text: string) => text.match(/\S+/g)?.length || 0;

const chartTasks = [
  'The graph shows the percentage of commuters using public transport in two cities between 2000 and 2020. {"years":[2000,2005,2010,2015,2020],"series":[[20,30,40,55,65],[60,50,45,45,50]]}',
  "The charts show how two towns allocated their annual transport budgets in 2025. Roads/Rail/Cycling in Westport 55/20/25%, Eastport 30/40/30%",
  "The table shows the total number of students and the chart shows the percentage living on campus at a college. 2010/15/20 enrolment 1000/1500/2000, campus 60/50/40%",
];

const errorMarkers = [
  "مقادیر دقیق",
  "عدد دوم بزرگ‌تر است",
  "عدد دوم کوچک‌تر است",
  "دو مقدار برابرند",
  "به جای فعل تغییر در زمان",
];

describe("writingModels", () => {
  it("provides one complete model response for each of the 8 writing formats", () => {
    expect(writingModels).toHaveLength(8);
    writingModels.forEach((item, index) => {
      const words = wordCount(item.model);
      const min = index < 5 ? 160 : 260;
      const max = index < 5 ? 195 : 295;
      expect(words).toBeGreaterThanOrEqual(min);
      expect(words).toBeLessThanOrEqual(max);
      expect(item.notesFa.trim().length).toBeGreaterThan(20);
      expect(item.phrases.length).toBeGreaterThanOrEqual(4);
    });
  });

  it("matches exact stimulus figures and comparison language in chart tasks", () => {
    chartTasks.forEach((task, index) => {
      const rows = chartRows(task);
      expect(rows.length).toBeGreaterThan(0);
      const findings = checkChart(rows, writingModels[index].model);
      for (const { note } of findings) {
        for (const marker of errorMarkers) {
          expect(note).not.toContain(marker);
        }
      }
    });
  });

  it("provides 8 verified Band 7+ model responses for the 4 mock exams", () => {
    expect(mockWritingModels).toHaveLength(4);
    mockWritingModels.forEach(([task1, task2]) => {
      [task1, task2].forEach((item, n) => {
        const words = wordCount(item.model);
        expect(words).toBeGreaterThanOrEqual(n === 0 ? 160 : 260);
        expect(words).toBeLessThanOrEqual(n === 0 ? 195 : 295);
        expect(item.notesFa.trim().length).toBeGreaterThan(20);
        expect(item.phrases.length).toBeGreaterThanOrEqual(4);
      });
    });
    const mockCharts = [
      [
        0,
        "Compare key features. 33, 39, 60, 61 percent (2010, 2015, 2020, 2025)",
      ],
      [
        3,
        "2010 and 2025 percentages: 21, 42, 65, 64 versus 64, 65, 42, 21",
      ],
    ] as const;
    for (const [idx, task] of mockCharts) {
      const rows = chartRows(task);
      expect(rows.length).toBeGreaterThan(0);
      const findings = checkChart(rows, mockWritingModels[idx][0].model);
      for (const { note } of findings) {
        for (const marker of errorMarkers) {
          expect(note).not.toContain(marker);
        }
      }
    }
  });
});
