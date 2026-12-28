import React, { useState } from "react";
import { fold } from "../lib/lexicon";
import { custom } from "../lib/wordData";

export function prepareDeck(
  rows: string[][],
  columns: number[],
  header: boolean,
  all,
  s,
) {
  if (!rows.length) return { valid: [], skipped: [] };
  const base = new Map<string, any>(all.map((w) => [fold(w.word), w]));
  const seen = new Set(
    [
      ...Object.keys(s.cards),
      ...(s.personalWords || []).map((w) => w.word),
    ].map(fold),
  );
  const valid: any[] = [],
    skipped: string[] = [];
  const [front, back, example] = columns;
  rows.forEach((row, i) => {
    if (header && i === 0) return;
    const word = row[front] || "",
      fa = row[back] || "",
      key = fold(word);
    const prior = base.get(key);
    const scratch: any = { cards: {} };
    const card = custom(scratch, prior ? [prior] : [], {
      word,
      fa,
      example: (row[example] || "").slice(0, 600),
      level: prior?.level,
      topic: prior?.topics[0],
    });
    if (
      !card ||
      front === back ||
      !key ||
      /^([=+@]|{{c\d+::)/i.test(word) ||
      /\{\{c\d+::/i.test(fa)
    )
      skipped.push("#" + (i + 1) + " · Invalid fields");
    else if (seen.has(key))
      skipped.push("#" + (i + 1) + " · Duplicate · " + word);
    else {
      seen.add(key);
      valid.push({
        card: { ...card, estimated: prior?.estimated ?? true },
        review: scratch.cards[card.word],
      });
    }
  });
  return { valid, skipped };
}

export function DeckImport({ api, s, all, save }) {
  const [rows, setRows] = useState<string[][]>([]),
    [cols, setCols] = useState([0, 1, -1]),
    [header, setHeader] = useState(false),
    [busy, setBusy] = useState(false),
    [msg, setMsg] = useState("");
  async function read(file: File) {
    if (!file) return;
    setMsg("");
    setRows([]);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const data = await api("deck-preview", fd);
      setCols([0, 1, -1]);
      setHeader(/^(word|english|front|term|واژه)$/i.test(data[0][0]));
      setRows(data);
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  }
  const { valid, skipped } = React.useMemo(
    () => prepareDeck(rows, cols, header, all, s),
    [rows, cols, header, all, s.cards],
  );
  const width = Math.max(0, ...rows.map((x) => x.length));
  function apply() {
    const batch = prepareDeck(rows, cols, header, all, s);
    if (!batch.valid.length) return;
    s.personalWords = [
      ...batch.valid.map((x) => x.card),
      ...(s.personalWords || []),
    ];
    for (const { card, review } of batch.valid) s.cards[card.word] = review;
    save(true);
    setMsg("Imported " + batch.valid.length + " cards");
    setRows([]);
  }
  return (
    <details
      className="panel"
      style={{ minWidth: 0, overflowWrap: "anywhere", maxWidth: "100%" }}
    >
      <summary>Import Anki / CSV · ورود گروهی</summary>
      <p dir="rtl">
        فایل APKG یا متن UTF-8 با ستون انگلیسی و معنی انتخاب کن. حداکثر ۵۰۰۰
        ردیف و ۳۲ مگابایت. فقط متن وارد می‌شود. رسانه، زمان‌بندی قبلی و کارت‌های
        جای‌خالی Anki منتقل نمی‌شوند. واژه‌های ذخیره‌شده دست‌نخورده می‌مانند.
        سطح واژه‌های ناشناخته موقتاً B1 است.
      </p>
      <input
        style={{ maxWidth: "100%" }}
        type="file"
        aria-label="Import vocabulary"
        accept=".csv,.tsv,.txt,.apkg"
        disabled={busy}
        onChange={(e) => {
          read(e.target.files[0]);
          e.target.value = "";
        }}
      />
      <p role="status">{busy ? "Reading…" : msg}</p>
      {!!rows.length && (
        <>
          <label>
            <input
              type="checkbox"
              checked={header}
              onChange={(e) => setHeader(e.target.checked)}
            />{" "}
            Skip header
          </label>
          {["English field", "Meaning field", "Example field"].map(
            (name, k) => (
              <p key={name}>
                <label>
                  {name}{" "}
                  <select
                    style={{ maxWidth: "100%" }}
                    aria-label={name}
                    value={cols[k]}
                    onChange={(e) =>
                      setCols(
                        cols.map((n, j) => (j === k ? +e.target.value : n)),
                      )
                    }
                  >
                    {k === 2 && <option value={-1}>None</option>}
                    {Array.from({ length: width }, (_, n) => (
                      <option key={n} value={n}>
                        {n + 1} · {rows[0][n]?.slice(0, 22)}
                      </option>
                    ))}
                  </select>
                </label>
              </p>
            ),
          )}
          <p>
            {valid.length} ready · {skipped.length} skipped
          </p>
          {valid.slice(0, 5).map(({ card }) => (
            <p key={card.word}>
              <b>{card.word}</b> · {card.fa} {card.examples[0]}
            </p>
          ))}
          {!!skipped.length && (
            <details>
              <summary>Skipped rows</summary>
              <div style={{ maxHeight: 180, overflow: "auto" }}>
                {skipped.map((x) => (
                  <div key={x}>{x}</div>
                ))}
              </div>
            </details>
          )}
          <button disabled={!valid.length} className="primary" onClick={apply}>
            Import {valid.length} cards
          </button>
          <button onClick={() => setRows([])}>Cancel import</button>
        </>
      )}
    </details>
  );
}
