import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const browser=await chromium.launch({executablePath:process.env.LOCALAPPDATA+"/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe"});
try{
 const p=await browser.newPage();
 p.setDefaultTimeout(5000);
 const errors=[],messages=[],requested=[];
 p.on("pageerror",e=>errors.push(e.message));
 await p.route("**/api/state",r=>r.fulfill({json:{rev:98765,body:{}}}));
 await p.route("**/api/restore/**",r=>{requested.push(r.request().url());return r.fulfill({json:98766});});
 await p.goto(process.env.ACADEMY_URL||"http://127.0.0.1:8390");
 await p.locator("aside button").filter({hasText:"Settings"}).first().click();
 const input=p.locator('input[accept=".zip"]');
 const zip=execFileSync(".venv/Scripts/python",["-c","import sys,io,zipfile,json; f=io.BytesIO();z=zipfile.ZipFile(f,'w');z.writestr('academy.json',json.dumps(dict(done={},cards={'study':{}},correctionLog=[{},{}])));z.close();sys.stdout.buffer.write(f.getvalue())"]);
 p.on("dialog",async d=>{
   messages.push(d.message());
   if(messages.length===3)await d.accept();else await d.dismiss();
 });
 async function check(buffer){
   const dialog=p.waitForEvent("dialog");
   await input.setInputFiles({name:"test.zip",mimeType:"application/zip",buffer});
   await dialog;
 }
 await check(Buffer.from("bad"));
 assert.match(messages[0],/Invalid/);
 await check(zip);
 assert.match(messages[1],/1 کارت.*2 خطا/);
 assert.equal(requested.length,0);
 const restored=p.waitForResponse(r=>r.url().includes("/api/restore/"));
 await check(zip);
 await restored;
 assert.equal(requested.length,1);
 assert(requested[0].endsWith("/98765"));
 assert.deepEqual(errors,[]);
 console.log("PASS real preview, damaged ZIP, cancel, same-file retry and mocked restore");
} finally{await browser.close()}
