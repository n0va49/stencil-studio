'use strict';
const crypto = require('crypto');
const fs = require('fs');

function parseVer(v) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(String(v || '').trim());
  return m ? [+m[1], +m[2], +m[3]] : null;
}
function isNewer(candidate, current) {
  const a = parseVer(candidate), b = parseVer(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}
async function fetchLatest(repo, f = fetch) {
  const r = await f('https://api.github.com/repos/' + repo + '/releases/latest', {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'StencilStudio-Updater' },
    signal: AbortSignal.timeout(15000)
  });
  if (r.status === 404) return null;               // noch kein Release
  if (!r.ok) throw new Error('GitHub antwortet mit Status ' + r.status);
  const j = await r.json();
  const a = (j.assets || []).find(x => x && x.name === 'Stencil-Studio-Setup.exe');
  return {
    tag: String(j.tag_name || ''),
    notes: String(j.body || '').slice(0, 1500),
    asset: a ? { url: String(a.browser_download_url || ''), size: Number(a.size) || 0, digest: String(a.digest || '') } : null
  };
}
/* lädt die Datei, prüft Größe und (falls von GitHub angegeben) SHA-256 */
async function download(repo, asset, dest, opts = {}) {
  const f = opts.fetch || fetch;
  if (!asset || !asset.url.startsWith('https://github.com/' + repo + '/releases/download/')) throw new Error('Unerwartete Download-Adresse');
  const r = await f(asset.url, { headers: { 'User-Agent': 'StencilStudio-Updater' }, redirect: 'follow' });
  if (!r.ok || !r.body) throw new Error('Download fehlgeschlagen (Status ' + r.status + ')');
  const total = asset.size || Number(r.headers.get('content-length')) || 0;
  const hash = crypto.createHash('sha256');
  const out = fs.createWriteStream(dest);
  let got = 0;
  try {
    for await (const chunk of r.body) {
      hash.update(chunk); got += chunk.length;
      if (!out.write(chunk)) await new Promise(res => out.once('drain', res));
      if (opts.onProgress && total) opts.onProgress(Math.min(1, got / total));
    }
    await new Promise((res, rej) => { out.end(err => err ? rej(err) : res()); });
    if (asset.size && got !== asset.size) throw new Error('Datei unvollständig (' + got + ' von ' + asset.size + ' Bytes)');
    const m = /^sha256:([0-9a-f]{64})$/i.exec(asset.digest || '');
    if (m && hash.digest('hex') !== m[1].toLowerCase()) throw new Error('Prüfsumme stimmt nicht, Datei wird verworfen');
    if (!asset.size && !m) throw new Error('Keine Größe oder Prüfsumme zur Kontrolle vorhanden');
  } catch (e) {
    try { out.destroy(); } catch (x) {}
    try { fs.unlinkSync(dest); } catch (x) {}
    throw e;
  }
  return dest;
}
module.exports = { parseVer, isNewer, fetchLatest, download };
