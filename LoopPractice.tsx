import React, { useEffect, useRef, useState } from "react";
type Word = [number, number, string];
export function segments(words: Word[]) {
  const out: { start: number; end: number; text: string }[] = [];
  let from = 0;
  words.forEach(([, end, w], i) => {
    const next = words[i + 1];
    if (
      next &&
      i - from < 11 &&
      next[0] - end < 0.85 &&
      !(i - from >= 4 && /[.!?]$/.test(w))
    )
      return;
    const start = Math.max(0, words[from][0] - 0.06);
    if (end > start)
      out.push({
        start,
        end:
          end + Math.min(0.12, Math.max(0, (next?.[0] ?? end + 1) - end) / 2),
        text: words
          .slice(from, i + 1)
          .map((x) => x[2])
          .join(" "),
      });
    from = i + 1;
  });
  return out;
}
function tokens(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .match(/[a-z0-9]+(?:'[a-z0-9]+)*/g) || []
  );
}
export function compareWords(reference: string, answer: string) {
  const a = tokens(reference),
    b = tokens(answer);
  const d = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => i + j),
  );
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + Number(a[i - 1] !== b[j - 1]),
      );
  let i = a.length,
    j = b.length;
  const changes: string[] = [];
  while (i || j) {
    if (i && j && a[i - 1] === b[j - 1]) {
      i--;
      j--;
    } else if (i && d[i][j] === d[i - 1][j] + 1) changes.unshift("+ " + a[--i]);
    else if (j && d[i][j] === d[i][j - 1] + 1) changes.unshift("− " + b[--j]);
    else changes.unshift(b[--j] + " → " + a[--i]);
  }
  return changes;
}
export function LoopPractice({ words, track, s, save, player, Recorder }: any) {
  const parts = React.useMemo(() => segments(words), [words]);
  const [index, setIndex] = useState(0),
    [answer, write] = useState(""),
    [shown, show] = useState(false),
    [speed, rate] = useState(1),
    [error, fail] = useState("");
  const timer = useRef<number>(0);
  const part = parts[index];
  function stop() {
    window.clearInterval(timer.current);
    timer.current = 0;
    const a = player.current;
    if (a) {
      a.pause();
      a.playbackRate = 1;
    }
  }
  useEffect(
    () => () => {
      window.clearInterval(timer.current);
    },
    [],
  );
  if (!part) return null;
  const key = track + "-" + index;
  const pending = parts
    .map((_, i) => i)
    .filter((i) => s.dictation?.[track + "-" + i]?.pending);
  function move(i: number) {
    stop();
    setIndex(i);
    write("");
    show(false);
    fail("");
  }
  function play(count: number) {
    stop();
    fail("");
    const a = player.current;
    a.currentTime = part.start;
    a.playbackRate = speed;
    const playOnce = () =>
      a.play().catch((e) => {
        if (e.name !== "AbortError") {
          stop();
          fail("Audio unavailable. Try again.");
        }
      });
    playOnce();
    timer.current = window.setInterval(() => {
      if (a.paused && !a.ended) {
        stop();
        return;
      }
      if (a.currentTime >= part.end || a.ended) {
        if (--count > 0) {
          a.currentTime = part.start;
          playOnce();
        } else stop();
      }
    }, 35);
  }
  const diff = compareWords(part.text, answer);
  function check() {
    s.dictation ??= {};
    const old = s.dictation[key];
    s.dictation[key] = {
      pending: !!diff.length,
      misses: (old?.misses || 0) + Number(!!diff.length),
      answer,
    };
    show(true);
    save(true);
    if (diff.length) play(2);
  }
  return (
    <details
      onToggle={(e) => {
        if (!e.currentTarget.open && timer.current) stop();
      }}
    >
      <summary>Dictation & shadowing · {pending.length} to retry</summary>
      <p dir="rtl">
        قطعه را گوش کن و بنویس. اگر اختلافی باشد دو بار پخش می‌شود. متن خودکار
        ممکن است خطا داشته باشد. این تمرین در نمرهٔ آزمون اثر ندارد.
      </p>
      <div className="row">
        <select
          aria-label="Audio segment"
          value={index}
          onChange={(e) => move(+e.target.value)}
        >
          {parts.map((x, i) => (
            <option key={i} value={i}>
              {i + 1} / {parts.length} · {x.start.toFixed(1)}s{" "}
              {pending.includes(i) ? "↻" : ""}
            </option>
          ))}
        </select>
        <select
          aria-label="Playback speed"
          value={speed}
          onChange={(e) => {
            stop();
            rate(+e.target.value);
          }}
        >
          {[0.65, 0.8, 1, 1.15].map((x) => (
            <option key={x} value={x}>
              {x}×
            </option>
          ))}
        </select>
        <button onClick={() => play(1)}>Play segment</button>
        <button onClick={() => play(3)}>Repeat ×3</button>
        <button onClick={stop}>Stop</button>
      </div>
      {error && <p>{error}</p>}
      <textarea
        aria-label="Dictation answer"
        maxLength={350}
        spellCheck={false}
        value={answer}
        onChange={(e) => {
          write(e.target.value);
          show(false);
        }}
      />
      <div className="row">
        <button disabled={shown || !tokens(answer).length} onClick={check}>
          Check dictation
        </button>
        <button
          disabled={!pending.length}
          onClick={() => move(pending.find((i) => i > index) ?? pending[0])}
        >
          Retry missed
        </button>
        <button
          disabled={index + 1 === parts.length}
          onClick={() => move(index + 1)}
        >
          Next segment
        </button>
      </div>
      {shown && (
        <>
          <p>
            {diff.length ? "Compare with transcript" : "Transcript matched"}
          </p>
          <blockquote>{part.text}</blockquote>
          {diff.length > 0 && (
            <>
              <p>{diff.join(" · ")}</p>
              <p dir="rtl">
                علامت + یعنی جا افتاده، − یعنی اضافه و پیکان یعنی جایگزینی. بعد
                از شنیدن دوباره، پاسخ را اصلاح کن.
              </p>
            </>
          )}
        </>
      )}
      <p dir="rtl">
        این قطعه را با همان ریتم تکرار کن. صدای خودت را ضبط کن و با نمونه مقایسه
        کن.
      </p>
      <Recorder key={key} id={"loop-" + key} />
    </details>
  );
}
