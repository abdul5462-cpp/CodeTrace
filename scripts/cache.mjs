import { readdirSync, writeFileSync } from "node:fs";
const assets = readdirSync("out", { recursive: true })
  .filter(
    (x) =>
      /\.(js|css|woff2|html|svg|json|png|ttf)$/.test(x) &&
      !x.includes("preview"),
  )
  .map((x) => "/" + x.replaceAll("\\", "/"));
writeFileSync(
  "out/sw.js",
  `
const cacheName='codetrace-${Date.now()}'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(${JSON.stringify([...assets, "/"])})).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('codetrace-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(cacheName).then(c=>c.match(e.request)).then(m=>m||fetch(e.request)))}
`,
);
