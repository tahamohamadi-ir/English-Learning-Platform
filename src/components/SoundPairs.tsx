import React, { useState } from "react";
import groups from "../../data/contrasts.json";
import { Voice } from "./Voice";

export const pairs = groups.flatMap(([left, right, tip, ...words], group) =>
  words.map((key) => ({ key, group, words: key.split(" "), left, right, tip })),
);
export function recordPair(previous, correct: boolean, now: number) {
  const streak = correct ? (previous?.streak || 0) + 1 : 0;
  return {
    streak,
    attempts: (previous?.attempts || 0) + 1,
    missed: (previous?.missed || 0) + Number(!correct),
    due:
      now +
      (streak ? [1, 3, 7, 14, 30][Math.min(4, streak - 1)] * 86400000 : 60000),
  };
}
export function nextPair(log, group: number, current: number, now: number) {
  const choices = pairs
    .map((p, i) => i)
    .filter((i) => (group === -1 || pairs[i].group === group) && i !== current);
  function score(i) {
    const item = log[pairs[i].key];
    return !item ? 0 : item.due <= now ? item.due - now - 1 : item.due - now;
  }
  return choices.sort((a, b) => score(a) - score(b))[0];
}
const randomSide = () => (Math.random() < 0.5 ? 0 : 1);
export function SoundPairs({ s, save, Recorder }: any) {
  const log = s.soundPairs || {};
  const [group, select] = useState(-1),
    [index, pick] = useState(() => nextPair(log, -1, -1, Date.now())),
    [side, target] = useState(randomSide),
    [heard, enable] = useState(false),
    [choice, answer] = useState(-1);
  const p = pairs[index],
    item = log[p.key],
    shown = choice >= 0;
  function start(g: number, skip: number) {
    select(g);
    pick(nextPair(s.soundPairs || {}, g, skip, Date.now()));
    target(randomSide());
    enable(false);
    answer(-1);
  }
  function submit(j: number) {
    if (!heard || shown) return;
    s.soundPairs ??= {};
    s.soundPairs[p.key] = recordPair(item, j === side, Date.now());
    answer(j);
    save(true);
  }
  return (
    <details className="panel soundPairs">
      <summary>Minimal pairs · تمرین تفاوت آواها</summary>
      <p dir="rtl">
        به واژهٔ آخر جمله گوش کن. از بین دو گزینه یکی را انتخاب کن، سپس هر دو را
        بگو و صدایت را با نمونه مقایسه کن. این تمرین برای تشخیص شنیداری است و
        نمرهٔ تلفظ تولید نمی‌کند.
      </p>
      <p>
        {pairs.filter((x) => log[x.key]).length} / {pairs.length} practised ·{" "}
        {pairs.filter((x) => log[x.key]?.due <= Date.now()).length} due
      </p>
      <select
        aria-label="Sound contrast"
        value={group}
        onChange={(e) => start(+e.target.value, -1)}
      >
        <option value={-1}>Mixed · review first</option>
        {groups.map(([l, r], i) => (
          <option key={i} value={i}>
            /{l}/ ↔ /{r}/
          </option>
        ))}
      </select>
      <div key={index + "-" + group} onEndedCapture={() => enable(true)}>
        <Voice
          text={"I said " + p.words[side] + "."}
          paid={s.mode === "paid"}
        />
      </div>
      <div className="row">
        {p.words.map((word, j) => (
          <button
            className="option"
            key={word}
            disabled={!heard || shown}
            onClick={() => submit(j)}
          >
            {word}
            {shown && j === side ? " ✓" : ""}
          </button>
        ))}
      </div>
      {shown && (
        <>
          <h3>
            {choice === side ? "Correct" : "Try again later"} · {p.words[side]}
          </h3>
          <p>
            {p.words[0]} /{p.left}/ · {p.words[1]} /{p.right}/
          </p>
          <p dir="rtl">{p.tip}</p>
          <p>
            Missed {item.missed} / {item.attempts} · Review{" "}
            {new Date(item.due).toLocaleString()}
          </p>
          <Voice
            key={p.key}
            text={p.words.map((w) => "I said " + w + ".").join(" ")}
            paid={s.mode === "paid"}
          />
          <Recorder key={p.key} id={"pair-" + p.key.replace(" ", "-")} />
        </>
      )}
      <button className="primary" onClick={() => start(group, index)}>
        {shown ? "Next pair" : "Skip pair"}
      </button>
    </details>
  );
}
