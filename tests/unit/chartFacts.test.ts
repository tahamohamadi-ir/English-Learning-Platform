import { it, expect } from "vitest";
import { change, checkChart, chartRows } from "../../src/lib/chartFacts";
it("separates relative percentages from percentage points", () => {
  expect(change(20, 30)).toEqual({ points: 10, relative: 50 });
  expect(change(0, 10)).toEqual({ points: 10, relative: null });
  expect(change(60, 40)).toEqual({ points: -20, relative: -33.3 });
});
it("checks direction and named series without mixing areas", () => {
  const rows = chartRows("Urban: 64%, 82%, 94%. Rural: 28%, 55%, 86%.");
  expect(
    checkChart(rows, "The urban share fell from 28% in 2010 to 55% in 2015."),
  ).toHaveLength(3);
  expect(
    checkChart(rows, "The rural share rose from 28% in 2010 to 55% in 2015."),
  ).toHaveLength(1);
  expect(
    checkChart(rows, "The figure climbed from 28% in 2010 to 55% in 2015."),
  ).toHaveLength(1);
  expect(
    checkChart(rows, "The share declined from 28.5% to 28.5%.")[0].note,
  ).toContain("remained unchanged");
});
it("reads each supported chart and skips nonnumeric tasks", () => {
  expect(
    chartRows(
      "Compare key features. 20, 38, 65, 48 percent (2010, 2015, 2020, 2025).",
    )[0].values,
  ).toEqual([20, 38, 65, 48]);
  expect(
    chartRows(
      "2010 and 2025 percentages: 20, 38, 65, 48 versus 48, 65, 38, 20",
    )[2].values,
  ).toEqual([65, 38]);
  expect(
    chartRows(
      'public transport in two cities. {"years":[2000,2005,2010,2015,2020],"series":[[20,30,40,55,65],[60,50,45,45,50]]}',
    )[1].values[1],
  ).toBe(50);
  expect(
    chartRows("Roads/Rail/Cycling in Westport 55/20/25%, Eastport 30/40/30%")[1]
      .timeline,
  ).toBe(false);
  expect(
    chartRows("2010/15/20 enrolment 1000/1500/2000, campus 60/50/40%")[0]
      .values,
  ).toEqual([60, 50, 40]);
  expect(chartRows("Describe the process")).toEqual([]);
  expect(chartRows(undefined)).toEqual([]);
});
it("avoids guessing a series from a partial name and distinguishes cross-sectional data", () => {
  const pie = chartRows(
    "Roads/Rail/Cycling in Westport 55/20/25%, Eastport 30/40/30%",
  );
  expect(checkChart(pie, "Spending rose from 20% to 40%.")[0].note).toContain(
    "compared with",
  );
  const rows = chartRows(
    "2010 and 2025 percentages: 20, 38, 65, 48 versus 48, 65, 38, 20",
  );
  expect(
    checkChart(
      rows,
      "For those aged 60, interest fell from 47% in 2010 to 20% in 2025.",
    ),
  ).toHaveLength(1);
  expect(
    checkChart(
      rows,
      "For those aged 60+, interest fell from 47% in 2010 to 20% in 2025.",
    ),
  ).toHaveLength(2);
  expect(
    checkChart(
      rows,
      "For those aged 18-24, interest rose from 20% in 2010 to 48% in 2025.",
    ),
  ).toHaveLength(1);
});
