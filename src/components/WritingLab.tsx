import React, { useState } from "react";
import { writingModels } from "../lib/writingModels";
const prompts = [
  [
    "Line graph",
    "The graph shows the percentage of commuters using public transport in two cities between 2000 and 2020.",
    "City A rose throughout. City B initially fell and was overtaken between 2010 and 2015. Use figures to support both changes.",
  ],
  [
    "Pie charts",
    "The charts show how two towns allocated their annual transport budgets in 2025.",
    "Roads dominate in Westport. In Eastport the rail share is twice that of Westport. Percentages cannot establish the amounts spent.",
  ],
  [
    "Mixed visuals",
    "The table shows the total number of students and the chart shows the percentage living on campus at a college.",
    "Enrolment doubled. The proportion living on campus fell, yet the actual number rose from 600 to 800.",
  ],
  [
    "Object diagram",
    "The diagrams show how a solar lamp stores energy during the day and illuminates a path at night.",
    "Distinguish the two operating conditions. Follow energy from collection to storage and use. Do not invent charging times.",
  ],
  [
    "Natural cycle",
    "The illustration shows the life cycle of a frog.",
    "Describe a repeating cycle. Compare the early aquatic stages with the gradual development of legs and loss of the tail.",
  ],
  [
    "Two-part essay",
    "In many cities people live alone more often than in the past. Why has this happened? How does it affect local services?",
    "Address both questions. Explain how one driver of the trend leads to a specific change in demand for services.",
  ],
  [
    "Positive or negative",
    "Some universities now make their lecture recordings freely available to the public. Is this a positive or negative development?",
    "State a judgement and weigh wider access against a potential drawback. Distinguish viewing lectures from receiving assessment.",
  ],
  [
    "Advantages and disadvantages",
    "Some employers offer a four-day working week with longer working days. What are the advantages and disadvantages for employees?",
    "Compare commuting savings with fatigue. Focus on employees and avoid assuming the total working hours fall.",
  ],
];
const series = [
  [20, 30, 40, 55, 65],
  [60, 50, 45, 45, 50],
];
const years = [2000, 2005, 2010, 2015, 2020];
function Stimulus({ i }) {
  if (i === 0)
    return (
      <div className="stimulus">
        <svg
          className="chartSvg"
          viewBox="0 0 330 190"
          role="img"
          aria-label="Public transport use"
        >
          <title>Public transport use in percent</title>
          {[0, 20, 40, 60, 80].map((y) => (
            <g key={y}>
              <path d={"M40 " + (145 - y * 1.5) + "h270"} stroke="var(--border-strong)" />
              <text x="1" y={149 - y * 1.5} fill="currentColor" fontSize="11">
                {y}%
              </text>
            </g>
          ))}
          {years.map((y, j) => (
            <text key={y} x={45 + j * 63} y="162" textAnchor="middle" fill="currentColor" fontSize="11">
              {y}
            </text>
          ))}
          {series.map((row, j) => (
            <g key={j} fill={j ? "var(--chart-2)" : "var(--chart-1)"}>
              <polyline
                fill="none"
                stroke={j ? "var(--chart-2)" : "var(--chart-1)"}
                strokeWidth={2}
                strokeDasharray={j ? "6 3" : "none"}
                points={row
                  .map((v, k) => 45 + k * 63 + "," + (145 - v * 1.5))
                  .join(" ")}
              />
              {row.map((v, k) => (
                <circle key={k} cx={45 + k * 63} cy={145 - v * 1.5} r={3} />
              ))}
              <text x={60 + 120 * j} y="183" fontSize="11">
                {j ? "B · dashed" : "A · solid"}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  if (i === 1)
    return (
      <div className="bands">
        {["Westport", "Eastport"].map((name, j) => (
          <div key={name}>
            <b>{name}</b>
            <div
              style={{
                width: 130,
                height: 130,
                borderRadius: "50%",
                margin: "10px auto",
                background: j
                  ? "conic-gradient(var(--chart-1) 30%, var(--chart-2) 30% 70%, var(--chart-3) 70%)"
                  : "conic-gradient(var(--chart-1) 55%, var(--chart-2) 55% 75%, var(--chart-3) 75%)",
              }}
            />
            {["Roads", "Rail", "Cycling"].map((label, k) => (
              <div key={label}>
                <span style={{ color: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"][k] }}>
                  ●{" "}
                </span>
                {label}{" "}
                {
                  [
                    [55, 20, 25],
                    [30, 40, 30],
                  ][j][k]
                }
                %
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  if (i === 2)
    return (
      <>
        <table className="stimulus">
          <tbody>
            <tr>
              <td>Year</td>
              <td>2010</td>
              <td>2015</td>
              <td>2020</td>
            </tr>
            <tr>
              <td>Students</td>
              <td>1,000</td>
              <td>1,500</td>
              <td>2,000</td>
            </tr>
          </tbody>
        </table>
        <b>Living on campus</b>
        {[60, 50, 40].map((v, j) => (
          <div className="chart" key={j}>
            <small>{2010 + 5 * j}</small>
            <div style={{ width: v + "%" }} />
            {v}%
          </div>
        ))}
      </>
    );
  if (i === 3)
    return (
      <div className="bands">
        <div>
          Day ☀<hr />
          Sunlight → photovoltaic panel → rechargeable battery
          <br />
          Light sensor → LED off
        </div>
        <div>
          Night ☾<hr />
          Darkness → sensor → switch closes
          <br />
          Battery → LED → illuminated path
        </div>
      </div>
    );
  if (i === 4)
    return (
      <div className="stimulus">
        Eggs in water → tadpole with gills → hind legs appear → front legs
        develop → froglet with shrinking tail → adult frog → eggs in water ↺
      </div>
    );
  return null;
}
export function WritingLab({ s, Coach, Input, Rate }) {
  const [i, I] = useState(0);
  const id = "extraWriting" + i;
  const [name, prompt, hint] = prompts[i];
  const data =
    [
      JSON.stringify({ years, series }),
      "Roads/Rail/Cycling in Westport 55/20/25%, Eastport 30/40/30%",
      "2010/15/20 enrolment 1000/1500/2000, campus 60/50/40%",
      "Sunlight to panel to battery. Sensor turns LED on at night, off in daylight.",
      "Eggs, tadpole with gills, hind then front legs, tail shrinks, adult, eggs.",
    ][i] || "";
  return (
    <details className="panel">
      <summary>Extra writing practice · 8 formats</summary>
      <select
        aria-label="Writing format"
        value={i}
        onChange={(e) => I(+e.target.value)}
      >
        {prompts.map(([n], j) => (
          <option value={j} key={n}>
            {n}
          </option>
        ))}
      </select>
      <h3>
        {name} · Task {i < 5 ? 1 : 2}
      </h3>
      <p>{prompt}</p>
      <Stimulus i={i} />
      <p>
        {i < 5
          ? "Summarise the main features and make relevant comparisons."
          : "Give reasons and support your answer with relevant examples."}
      </p>
      <Input key={id} area id={id} placeholder="Draft here…" />
      <small>
        {s.draft[id]?.match(/\S+/g)?.length || 0} words · minimum{" "}
        {i < 5 ? 150 : 250}
      </small>
      <details key={name}>
        <summary>Check your approach</summary>
        <p>{hint}</p>
      </details>
      <details key={name + "model"}>
        <summary>Model response · پاسخ نمونه و تحلیل فارسی</summary>
        <small>
          {writingModels[i].model.match(/\S+/g)?.length || 0} words · Band 7+
          reference
        </small>
        {writingModels[i].model.split("\n\n").map((paragraph, j) => (
          <p dir="ltr" key={j}>
            {paragraph}
          </p>
        ))}
        <ul>
          {writingModels[i].phrases.map(([en, fa]) => (
            <li key={en}>
              <bdi>{en}</bdi> — <bdi dir="rtl">{fa}</bdi>
            </li>
          ))}
        </ul>
        <p dir="rtl">{writingModels[i].notesFa}</p>
      </details>
      <Rate
        key={id + "rate"}
        id={id}
        kind={i < 5 ? "report" : "essay"}
        task={prompt + " " + data}
      />
      <Coach
        key={name + "coach"}
        prompt={
          "Academic Writing Task " +
          (i < 5 ? 1 : 2) +
          ". " +
          prompt +
          " " +
          data
        }
        text={s.draft[id]}
      />
    </details>
  );
}
