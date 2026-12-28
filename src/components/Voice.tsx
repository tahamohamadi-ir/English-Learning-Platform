import React, { useEffect, useState, useRef } from "react";
export function Voice({ text, paid = false, autoLocal = false }) {
  const [voice, V] = useState("GB female"),
    [url, U] = useState(""),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  useEffect(() => {
    B(false);
    U("");
    M("");
  }, [text, voice]);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [text, voice]);
  useEffect(() => {
    if (autoLocal && !online) void say();
  }, [autoLocal, text]);
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const el = player.current;
    if (!url || !el) return;
    let time = el.currentTime;
    const hint =
      "پخش صدا پیش نمی‌رود. خروجی صوتی دستگاه را بررسی کن و دوباره پخش را بزن.";
    const timer = setInterval(() => {
      if (
        !el.paused &&
        !el.ended &&
        !el.seeking &&
        el.currentTime - time < 0.05
      )
        M(hint);
      time = el.currentTime;
    }, 4000);
    const reset = () => {
      if (el.ended || el.currentTime > time + 0.05)
        M((old) => (old === hint ? "" : old));
    };
    el.addEventListener("timeupdate", reset);
    el.addEventListener("ended", reset);
    return () => {
      clearInterval(timer);
      el.removeEventListener("timeupdate", reset);
      el.removeEventListener("ended", reset);
    };
  }, [url]);
  const online = voice.startsWith("Online ");
  async function say() {
    if (!text?.trim() || busy) return;
    if (
      online &&
      (!paid || !confirm("Send this text to OpenAI for paid speech synthesis?"))
    )
      return;
    const controller = new AbortController();
    pending.current = controller;
    B(true);
    M("");
    try {
      const r = await fetch("/api/pronounce", {
        signal: controller.signal,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voice: voice.replace("Online ", ""),
          text: text.slice(0, 1500),
          mode: online ? "paid" : "local",
          consent: online,
        }),
      });
      if (!r.ok) throw Error((await r.json()).detail);
      const audio = await r.blob();
      if (!controller.signal.aborted) U(URL.createObjectURL(audio));
    } catch (e) {
      if (!controller.signal.aborted) M(e.message);
    } finally {
      if (pending.current === controller) B(false);
    }
  }
  return (
    <div dir="ltr">
      <small>AI voice · {online ? "OpenAI · paid" : "Kokoro · local"}</small>
      <select
        aria-label="Voice"
        value={voice}
        onChange={(e) => V(e.target.value)}
      >
        {[
          "GB female",
          "GB male",
          "US female",
          "US male",
          ...(paid
            ? ["Online alloy", "Online nova", "Online coral", "Online sage"]
            : []),
        ].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
      <button disabled={busy || !text?.trim()} onClick={say}>
        {busy ? "Preparing…" : "Listen"}
      </button>
      {url && (
        <audio
          ref={player}
          controls
          autoPlay
          src={url}
          onError={() => M("پخش فایل ممکن نشد. دوباره Listen را بزن.")}
        />
      )}
      <p aria-live="polite" dir="auto">
        {msg}
      </p>
    </div>
  );
}
