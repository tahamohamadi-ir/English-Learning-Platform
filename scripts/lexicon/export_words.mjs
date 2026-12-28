import { createServer } from "vite";
import fs from "node:fs";
const vite = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true, include: [] },
  appType: "custom",
});
try {
  const { makeBank } = await vite.ssrLoadModule("/src/lib/wordData.ts");
  const read = (f) =>
    JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, ""));
  const audited = process.argv.includes("--audit");
  const bank = makeBank(
    read("private/course.json"),
    read("public/english-lexicon.json"),
    audited ? read("public/word-review.json") : {},
  );
  fs.writeFileSync(
    audited ? "private/lex/baseline.json" : "private/lex/merged.json",
    JSON.stringify(bank),
  );
} finally {
  await vite.close();
}
