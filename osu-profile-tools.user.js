// ==UserScript==
// @name         osu! Profile Tools
// @namespace    https://osu.ppy.sh/
// @version      1.3.2
// @homepageURL  https://github.com/deyvien/osu-profile-tools
// @description  Compare osu!mania best plays by key count and date, customize dates, cache beatmap covers and preview songs.
// @match        https://osu.ppy.sh/*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @connect      assets.ppy.sh
// @updateURL    none
// @downloadURL  none
// @noframes
// ==/UserScript==

(() => {
    'use strict';
    // A profile may be reached through Turbo without another document load.
    // Keep the original guard and preference key across the name change.
    const STYLE_ID = 'mania-best-by-keys-css';
    if (document.getElementById(STYLE_ID)) return;
    const PREF = 'mania-best-by-keys-v1';
    const LIMIT = 200, FIRST = 7, STEP = 25;
    const styles = document.createElement('style');
    styles.id = STYLE_ID;
    styles.textContent = `
.mb-head { display:flex!important; width:100%!important; align-items:center; flex-wrap:wrap; row-gap:8px; position:relative }
.mb-open { display:inline-grid; place-items:center; width:27px; height:27px; background:hsl(var(--hsl-b2)); border-radius:50%; color:#f3e7ec; margin:-4px 0 -4px 9px; padding:0; border:0; cursor:pointer }
.mb-open svg { width:16px; height:16px }
.mb-open:hover { background:hsl(var(--hsl-b1)) }
.mb-open[aria-expanded=true] { color:#291921; background:hsl(var(--hsl-h1)) }
.mb-panel { position:absolute; right:calc(100% + 54px); top:2px; z-index:10; display:flex; flex-direction:column; gap:14px; box-sizing:border-box; width:224px; max-width:calc(100vw - 24px); padding:18px; background:hsl(var(--hsl-b4)); border-radius:12px; box-shadow:0 3px 12px #0003; font:inherit; font-size:13px; font-weight:500; line-height:1.35; color:white; text-align:left; pointer-events:auto }
.mb-panel [hidden],.mb-panel[hidden],.mb-empty[hidden] { display:none!important }
.mb-panel label { font:inherit; margin:0; cursor:pointer; color:#d3c6cb }
.mb-panel label:has(:checked) { color:white }
.mb-panel :is(input,button,select):focus-visible,.mb-open:focus-visible { outline:2px solid hsl(var(--hsl-h1)); outline-offset:2px }
.mb-panel .mb-switch { margin:0; display:flex; flex-direction:column; gap:12px }
.mb-panel .mb-tabs { margin:0; gap:8px }
.mb-panel .mb-tabs button { font-size:14px }
.mb-line { height:1px; background:#604f57 }
.mb-query,.mb-panel .mb-format,.mb-panel select { display:flex; align-items:center; gap:8px; height:29px; width:100%; border-radius:16px; padding:0 12px; font:inherit; color:#fff; box-sizing:border-box; background:hsl(var(--hsl-b5)); border:0 }
.mb-panel .mb-query input { font:inherit; color:inherit; padding:0; background:transparent; border:none; outline:none; min-width:0; flex:1 }
.mb-query:focus-within { outline:2px solid hsl(var(--hsl-h1)); outline-offset:2px }
.mb-query .fas,.mb-clear,.mb-order .fa-chevron-down { font-size:11px; color:#bcaab2 }
.mb-clear { border:0; padding:0; background:none; cursor:pointer }
.mb-clear:hover .fas { color:white }
.mb-order,.mb-custom { display:flex; flex-direction:column; gap:6px }
.mb-select { position:relative }
.mb-panel select { appearance:none; padding:0 26px 0 30px; background:hsl(var(--hsl-b2)); cursor:pointer; color-scheme:dark }
.mb-select i { position:absolute; pointer-events:none; top:50%; transform:translateY(-50%) }
.mb-select i:first-child { left:12px; font-size:11px; color:hsl(var(--hsl-h1)) }
.mb-select i:last-child { right:12px }
.mb-custom label { display:flex; align-items:center; justify-content:space-between }
.mb-custom input[type=checkbox] { appearance:none; margin:0; width:28px; height:16px; border:none; border-radius:12px; background:#675a60; cursor:pointer }
.mb-custom input[type=checkbox]::after { content:''; display:block; width:12px; height:12px; border-radius:50%; background:white; margin:2px }
.mb-custom input[type=checkbox]:checked { background:hsl(var(--hsl-h1)) }
.mb-custom input[type=checkbox]:checked::after { transform:translateX(12px) }
.mb-query:has([aria-invalid=true]),.mb-panel .mb-format[aria-invalid=true] { box-shadow:inset 0 0 0 1px #f88 }
.mb-tip { font-size:12px; color:#ffc1d8; margin:5px 0 0; font-weight:400 }
.mb-empty { padding:12px 0; text-align:center; color:hsl(var(--hsl-f1)) }
[data-mb-list]:not([data-mb-grid]) { display:grid; grid-template-columns:minmax(0,1fr) }
[data-mb-list]:not([data-mb-grid])>.play-detail { grid-row:var(--mb-row); min-width:0; margin:1px 0 }
/* osu! binds the timestamp tooltip to <time>. Keep it over the formatted text. */
[data-mb-list] .play-detail__time[data-mb-date] { position:relative }
[data-mb-list] .play-detail__time[data-mb-date] time { position:absolute; inset:0; font-size:0; overflow:hidden; pointer-events:auto; cursor:text }
[data-mb-list] .play-detail__time[data-mb-date]::after { content:attr(data-mb-date); font-variant-numeric:tabular-nums; pointer-events:none }
.mb-head .title__count[data-mb-count] { font-size:0 }
.mb-head .title__count[data-mb-count]::after { content:attr(data-mb-count); font-size:12px }
@media(max-width:1479px) {
 .mb-panel { left:0; right:auto; top:calc(100% + 6px); max-height:65vh; overflow:auto; background:hsl(var(--hsl-b3)); box-shadow:0 5px 20px #0007 }
}
.mb-switch label { color:hsl(var(--hsl-f1)); display:flex; gap:6px; align-items:center; margin:0; cursor:pointer; font:inherit }
.mb-switch label:has(:checked) { color:white }
.mb-switch input[type=radio] { appearance:none; margin:0; width:14px; height:14px; border:2px solid currentColor; border-radius:50%; cursor:pointer }
.mb-switch input:checked { color:hsl(var(--hsl-h1)); background:radial-gradient(circle,currentColor 3px, transparent 3.6px) }
.mb-tabs { display:flex; flex-wrap:wrap; gap:7px; margin:3px 0 9px }
.mb-tabs button { font:inherit; font-weight:600; color:white; background:hsl(var(--hsl-b2)); display:flex; align-items:center; padding:5px 13px; gap:8px; border-radius:20px; border:0; cursor:pointer }
.mb-tabs button:hover { background:hsl(var(--hsl-b1)) }
.mb-tabs button[aria-pressed=true] { color:#261a21; background:hsl(var(--hsl-h1)) }
.mb-tabs span { font-size:12px; font-weight:500; opacity:.8 }
.mb-tabs button:focus-visible,.mb-switch input:focus-visible { outline:2px solid white; outline-offset:2px }
[data-mb-list]>.show-more-link, [data-mb-list]>[data-mb-away], .mb-tabs[hidden], .mb-more[hidden] { display:none!important }
[data-mb-list] .play-detail__beatmap .mb-difficulty { display:block; overflow:hidden; max-width:100%; pointer-events:none; color:inherit; text-decoration:none }
[data-mb-list] .play-detail__beatmap .mb-difficulty[data-mb-clipped] { pointer-events:auto }
[data-mb-list][data-mb-grid] { display:grid; grid-template-columns:repeat(var(--mb-cols),minmax(0,1fr)); column-gap:36px; row-gap:2px }
[data-mb-grid]>.play-detail,[data-mb-grid]>.mb-key { grid-area:var(--mb-row) / var(--mb-col); min-width:0; margin:0 }
[data-mb-grid]>.mb-key { display:flex; align-items:center; gap:8px; font-size:16px; font-weight:600; padding:4px 0; color:white }
.mb-key span { font-size:12px; line-height:16px; font-weight:500; color:hsl(var(--hsl-f1)); padding:0 9px; background:hsl(var(--hsl-b5)); border-radius:12px }
.mb-more.show-more-link { position:relative; bottom:auto; margin:9px auto 0 }
#mb-cache {font-family:inherit;position:relative;z-index:50;width:28px;height:28px;flex:none;margin-left:15px;align-self:center;line-height:1.35;color:white;font-size:14px}
#mb-cache *{box-sizing:border-box}
#mb-cache button{border:none;cursor:pointer;color:inherit;font:inherit}
#mb-cache .open{display:grid;place-items:center;padding:0;width:28px;height:28px;position:absolute;top:0;left:0;border-radius:50%;background:hsl(var(--hsl-b1));color:#f6eff4}
#mb-cache .open:hover{background:#77636c}
#mb-cache .open[aria-expanded=true]{background:hsl(var(--hsl-h1));color:#271a21}
#mb-cache .open svg{width:17px;height:17px}
#mb-cache .panel{width:232px;position:absolute;right:-9px;top:48px;padding:17px 16px 16px;background:hsl(var(--hsl-b4));box-shadow:0 4px 20px #0007;border-radius:12px}
#mb-cache .panel::before {content:"";position:absolute;top:-5px;right:18px;width:10px;height:10px;transform:rotate(45deg);background:hsl(var(--hsl-b4))}
#mb-cache .cache-heading{display:flex;gap:8px;align-items:center;font-size:15px;font-weight:600;margin:0 0 14px}
#mb-cache .cache-heading:before{content:'';width:3px;height:12px;border-radius:5px;background:hsl(var(--hsl-h1))}
#mb-cache .stat{display:flex;align-items:center;justify-content:space-between;margin-top:8px;font-size:13px;color:#d8cbd1}
#mb-cache .stat b{font-variant-numeric:tabular-nums;color:white;font-weight:600;font-size:14px}
#mb-cache .tools{display:grid;grid-template-columns:1fr 1fr;gap:8px;border-top:1px solid #5d4f56;padding-top:14px;margin-top:14px}
#mb-cache .tools button{display:flex;align-items:center;justify-content:center;gap:7px;padding:0;height:31px;background:hsl(var(--hsl-b2));border-radius:20px;font-weight:500;font-size:13px}
#mb-cache .tools button.clear{grid-column:1/-1;color:#ff9fae;background:#4a323b}
#mb-cache .tools button svg{width:14px;height:14px;stroke:currentColor;stroke-width:1.8;fill:none;stroke-linecap:round;stroke-linejoin:round}
#mb-cache [hidden]{display:none!important}
#mb-cache .tools button:hover{filter:brightness(1.25)}
#mb-cache .tools button:disabled{opacity:.5;cursor:default}
#mb-cache .mb-tip {margin-top:10px}
@media(max-width:1100px){ #mb-cache {margin-left:6px;margin-right:10px} }
.mb-more:disabled { opacity:.6 }
.mb-cover { position:relative; flex:none; width:58px; height:33px; margin-right:10px; border-radius:4px; overflow:hidden; background:hsl(var(--hsl-b5)); pointer-events:auto; z-index:1 }
:is([data-mb-compact], [data-mb-small]) .mb-cover { width:41px; height:29px; margin-right:7px }
.mb-cover img,.mb-cover button { display:block; width:100%; height:100%; object-fit:cover }
.mb-cover button { position:absolute; inset:0; padding:0; border:0; background:transparent; cursor:pointer; color:white; font-size:12px }
.mb-cover button:is(:hover,:focus-visible),.mb-cover:not(:has(img)) button { background:#150e1866 }
.mb-cover:has(img) button:not(:hover,:focus-visible) i { opacity:0 }
.mb-cover[data-audio-state=playing] .fa-play::before { content:"\\f04c" }
.mb-cover button:focus-visible { outline:2px solid hsl(var(--hsl-h1)); outline-offset:-2px }
@media(max-width:899px) { .mb-cover { width:36px; height:26px; margin-right:6px } }
@media (min-width: 900px) {
 /* Reuse the grade osu! already renders beside accuracy on small screens. */
 [data-mb-grade] .play-detail__icon--main { display:none }
 [data-mb-grade] .play-detail__icon--extra { display:block; width:40px; height:30px; margin-top:-14px }
 [data-mb-grade] .play-detail__score-detail { width:200px }
 [data-mb-grade][data-mb-compact] .play-detail__icon--extra { width:29px; margin-right:7px }
 [data-mb-grade][data-mb-compact] .play-detail__score-detail { width:146px }
 [data-mb-grade][data-mb-compact] .play-detail__score-detail-top-right { width:auto; flex:1 }
 [data-mb-grid] .play-detail__more { width:36px }
 [data-mb-compact] .play-detail__group--top { padding-left:10px; min-width:0 }
 [data-mb-compact] .play-detail__icon--main { width:29px; margin-right:7px }
 [data-mb-compact] .play-detail__mods { padding:0 5px }
 [data-mb-compact] .play-detail__mods .mod { font-size:17px }
 [data-mb-compact] .play-detail__score-detail { width:110px; padding:0 9px 0 4px }
 [data-mb-compact] .play-detail__score-detail-top-right { margin:0; width:100% }
 [data-mb-compact] .play-detail__accuracy-and-weighted-pp { display:flex; justify-content:space-between; gap:4px }
 [data-mb-compact] .play-detail__accuracy,[data-mb-compact] .play-detail__weighted-pp { min-width:0; width:auto; margin:0; font-size:13px }
 [data-mb-compact] .play-detail__pp-weight { font-size:11.5px }
 [data-mb-compact] .play-detail__pp { --desktop-width:69px; width:69px; padding:0 6px 0 14px; font-size:15px }
 [data-mb-compact] .play-detail__beatmap-and-time { gap:5px; min-width:0; max-width:100% }
 [data-mb-compact] .play-detail__beatmap { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0 }
 [data-mb-compact] .play-detail__time { margin:0; font-size:11px }
 [data-mb-compact] .play-detail__detail { min-width:0 }
 [data-mb-compact] .play-detail__title, [data-mb-compact] .play-detail__artist { font-weight:400 }
 [data-mb-small] .play-detail,[data-mb-compact] .play-detail[data-mb-crowded] { flex-direction:column }
 :is([data-mb-small] .play-detail,[data-mb-compact] [data-mb-crowded]) .play-detail__group--top { border-radius:10px 10px 0 0; padding-right:6px }
 :is([data-mb-small] .play-detail,[data-mb-compact] [data-mb-crowded]) .play-detail__mods { flex:1; min-width:0; border-radius:0 0 0 10px }
 :is([data-mb-small] .play-detail,[data-mb-compact] [data-mb-crowded]) .play-detail__group--bottom { min-height:36px }
}
@media(max-width:899px) {
 [data-mb-grade] .play-detail__icon--extra { width:32px; margin-top:-14px }
 [data-mb-grid] { column-gap:12px!important }
 .mb-switch { gap:10px }
}
`;
    document.head.append(styles);

    function readPrefs() {
        try { return JSON.parse(localStorage.getItem(PREF)) || {}; }
        catch { return {}; }
    }

    // For osu! converts an explicit key mod takes precedence over source CS.
    function keysFor(score) {
        for (const mod of score.mods || []) {
            const m = /^(?:K(\d{1,2})|(\d{1,2})K)$/.exec(mod.acronym || mod);
            if (m) return Number(m[1] || m[2]);
        }
        const map = score.beatmap;
        const keys = Number(map?.cs);
        if (map?.mode === 'mania' && Number.isInteger(keys) && keys >= 1 && keys <= 18) return keys;
        const tag = /\[(\d{1,2})K\]/i.exec(map?.version || '');
        return tag ? Number(tag[1]) : 0;
    }

    async function getBest(user, signal) {
        const results = new Map();
        for (let offset = 0; offset < LIMIT; offset += 100) {
            const url = new URL('/users/' + user + '/scores/best', location.origin);
            url.search = new URLSearchParams({ mode: 'mania', limit: 100, offset });
            const res = await fetch(url, { signal, headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } });
            if (!res.ok) throw new Error('Best Performance HTTP ' + res.status);
            const page = await res.json();
            if (!Array.isArray(page)) throw new Error('Unexpected score response');
            for (const score of page) {
                const id = String(score.id);
                const stamp = Date.parse(score.ended_at);
                if (!Number.isFinite(stamp)) throw new Error('Missing score date');
                const set = score.beatmapset;
                const cover = set?.covers?.['list@2x'] || set?.covers?.list;
                results.set(id, { id, key: keysFor(score), stamp,
                    cover: validCover(cover) ? cover : null,
                    preview: set?.preview_url, title: set?.title });
            }
            if (page.length < 100) break;
        }
        return results;
    }

    // Years are required. Day precision requires a month. Token order is free.
    function parseFormat(raw) {
        const value = raw.trim().toUpperCase();
        const parts = value.split(/[./-]/);
        const kinds = new Set(parts.map(part => part[0]));
        if (!parts.every(p => /^(YYYY|YY|MM?|DD?)$/.test(p)) ||
            kinds.size !== parts.length || !kinds.has('Y') ||
            (kinds.has('D') && !kinds.has('M')) ||
            new Set(value.match(/[./-]/g)).size > 1) return null;
        return value;
    }

    function printDate(stamp, format) {
        const date = new Date(stamp);
        const year = String(date.getFullYear());
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const fields = { YYYY: year, YY: year.slice(-2), M: month, MM: String(month).padStart(2, '0'),
            D: day, DD: String(day).padStart(2, '0') };
        return format.replace(/YYYY|YY|MM?|DD?/g, token => fields[token]);
    }

    function datePredicate(text, now = Date.now()) {
        if (!text.trim()) return () => true;
        const match = /^\s*(day|week|month|year)s?\s*(<=?|>=?)\s*(\d+)\s*$/i.exec(text);
        if (!match) return null;
        const unit = match[1].toLowerCase(), op = match[2], n = Number(match[3]);
        if (!Number.isSafeInteger(n)) return null;
        const cutoff = new Date(now);
        if (unit === 'day' || unit === 'week') {
            cutoff.setDate(cutoff.getDate() - n * (unit === 'week' ? 7 : 1));
        } else {
            // March 31 minus one month lands on the last day of February.
            const day = cutoff.getDate();
            cutoff.setMonth(cutoff.getMonth() - n * (unit === 'year' ? 12 : 1), 1);
            const end = new Date(cutoff);
            end.setMonth(end.getMonth() + 1, 0);
            cutoff.setDate(Math.min(day, end.getDate()));
        }
        const t = cutoff.getTime();
        if (!Number.isFinite(t)) return null;
        return stamp => {
            if (op === '<') return stamp > t;
            if (op === '<=') return stamp >= t;
            if (op === '>') return stamp < t;
            return stamp <= t;
        };
    }

    function element(tag, cls, content) {
        const node = document.createElement(tag);
        node.className = cls;
        if (content != null) node.textContent = content;
        return node;
    }

    const scoreId = row => row.querySelector('.play-detail__bg-link')?.pathname.split('/').pop();
    const label = key => key ? key + 'K' : 'Other';

    function enableDifficultyTooltip(row, observer) {
        const name = row.querySelector('.play-detail__beatmap');
        const score = row.querySelector('.play-detail__bg-link[href]');
        if (!name || !score || name.childElementCount || !name.textContent.trim()) return;
        // osu!'s own hover handler checks overflow on this class. Preserve the
        // score link underneath the label, including middle and modified clicks.
        const link = element('a', 'mb-difficulty u-ellipsis-overflow');
        link.href = score.href;
        link.tabIndex = -1;
        link.append(...name.childNodes);
        name.append(link);
        observer.observe(link);
    }

    const validCover = url => typeof url === 'string' &&
        /^https:\/\/assets\.ppy\.sh\/beatmaps\/\d+\/covers\/list(?:@2x)?\.jpg(?:\?\d+)?$/.test(url);
    const cacheName = 'osu-profile-tools-covers';
    let database;
    async function cache(mode, operation) {
        database ??= new Promise((resolve, reject) => {
            const open = indexedDB.open(cacheName, 1);
            open.onupgradeneeded = () => open.result.createObjectStore('covers');
            open.onerror = () => reject(open.error);
            open.onsuccess = () => {
                open.result.onversionchange = () => { open.result.close(); database = null; };
                resolve(open.result);
            };
        });
        const db = await database;
        return new Promise((resolve, reject) => {
            const tx = db.transaction('covers', mode);
            tx.onabort = () => reject(tx.error || new Error('Storage unavailable'));
            try {
                const result = operation(tx.objectStore('covers'));
                tx.oncomplete = () => resolve(result?.());
            } catch (err) { tx.abort(); reject(err); }
        });
    }
    function cachedCovers(urls) {
        return cache('readonly', store => {
            const reads = urls.map(url => store.get(url));
            return () => reads.map(r => r.result);
        });
    }
    function readCovers() {
        return cache('readonly', store => {
            const keys = store.getAllKeys(), images = store.getAll();
            return () => keys.result.map((url, i) => [url, images.result[i]]);
        });
    }

    // A UTF-8 manifest followed by the original JPEG bytes, with no base64 expansion.
    async function exportCovers() {
        const entries = await readCovers();
        const header = new TextEncoder().encode(JSON.stringify({
            format: 'osu-covers-v1', images: entries.map(([url, blob]) => [url, blob.size])
        }));
        const length = new DataView(new ArrayBuffer(4));
        length.setUint32(0, header.byteLength);
        const file = new Blob([length, header, ...entries.map(([, blob]) => blob)], {type:'application/octet-stream'});
        const link = element('a', '');
        link.download = 'osu-profile-tools.osucovers';
        link.href = URL.createObjectURL(file);
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    }

    async function importCovers(file) {
        const invalid = () => { throw new Error('Invalid cover file'); };
        const length = new DataView(await file.slice(0, 4).arrayBuffer()).getUint32(0);
        let offset = 4 + length;
        if (length > 16 * 1024 * 1024 || offset > file.size) invalid();
        const manifest = JSON.parse(await file.slice(4, offset).text());
        if (manifest.format !== 'osu-covers-v1' || !Array.isArray(manifest.images)) invalid();
        const entries = new Map();
        for (const [url, size] of manifest.images) {
            if (!validCover(url) || entries.has(url) || !Number.isInteger(size) ||
                size < 4 || size > 1048576 || offset + size > file.size) invalid();
            const blob = file.slice(offset, offset + size, 'image/jpeg');
            const magic = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
            if (magic[0] !== 255 || magic[1] !== 216) invalid();
            const bitmap = await createImageBitmap(blob);
            bitmap.close();
            entries.set(url, blob);
            offset += size;
        }
        if (offset !== file.size) invalid();
        // Validate the whole archive before writing, then commit all entries together.
        await cache('readwrite', store => {
            for (const [url, blob] of entries) store.put(blob, url);
        });
        document.dispatchEvent(new Event('mb-cache-import'));
    }

    let cachePanel;
    function attachCache() {
        const avatar = document.querySelector('.nav2__col--avatar');
        if (!avatar || cachePanel?.isConnected) return;
        if (cachePanel) { avatar.after(cachePanel); return; }
        const root = cachePanel = element('div', '');
        root.id = 'mb-cache';
        root.innerHTML = `<button type="button" class="open" title="Cache Management" aria-label="Cache Management" aria-expanded="false"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 4h4m4 0h8M2 10h10m4 0h2M2 16h3m4 0h9"/><circle cx="8" cy="4" r="2"/><circle cx="14" cy="10" r="2"/><circle cx="7" cy="16" r="2"/></svg></button>
 <aside class="panel" hidden>
 <div class="cache-heading">Cache Management</div>
 <div class="stat">Cached backgrounds<b>0</b></div>
 <div class="stat">Cache size<b>0 B</b></div>
 <div class="tools">
 <button><svg viewBox="0 0 20 20"><path d="M10 2v10m-4-4 4 4 4-4M3 12v5h14v-5"/></svg>Export</button>
 <button><svg viewBox="0 0 20 20"><path d="M10 12V2M6 6l4-4 4 4M3 12v5h14v-5"/></svg>Import</button>
 <button class="clear"><svg viewBox="0 0 20 20"><path d="M2.5 5h15M7 5V2.5h6V5M5 5l.7 12.5h8.6L15 5M8.5 8v6M11.5 8v6"/></svg>Clear cache</button>
 </div><input type="file" accept=".osucovers" hidden><div class="mb-tip" role="status" hidden></div></aside>`;
        const open = root.querySelector('.open'), panel = root.querySelector('aside');
        const [count, size] = root.querySelectorAll('.stat b');
        const [save, load, clear] = root.querySelectorAll('.tools button');
        const input = root.querySelector('input'), status = root.querySelector('[role=status]');
        let busy = false, empty = true;
        function controls() {
            load.disabled = busy;
            save.disabled = clear.disabled = empty || busy;
        }
        function message(text) {
            status.textContent = text;
            status.hidden = !text;
        }
        async function updateSize() {
            if (panel.hidden) return;
            try {
                const entries = await readCovers();
                const bytes = entries.reduce((sum, [, b]) => sum + b.size, 0);
                count.textContent = entries.length.toLocaleString();
                size.textContent = bytes < 1000 ? bytes + ' B' : bytes < 1e6 ?
                    (bytes / 1000).toFixed(1) + ' KB' : (bytes / 1e6).toFixed(2) + ' MB';
                empty = !entries.length;
                controls();
            } catch { message('Browser storage is unavailable.'); }
        }
        async function run(task, error) {
            if (busy) return;
            busy = true;
            controls();
            message('');
            try { await task(); }
            catch { message(error); }
            finally { busy = false; await updateSize(); controls(); }
        }
        function close() {
            panel.hidden = true;
            open.setAttribute('aria-expanded', 'false');
        }
        open.onclick = () => {
            if (!panel.hidden) return close();
            panel.hidden = false;
            open.setAttribute('aria-expanded', 'true');
            message('');
            controls();
            updateSize();
        };
        save.onclick = () => run(exportCovers, 'Could not export the cache.');
        load.onclick = () => input.click();
        input.onchange = () => {
            const file = input.files[0];
            input.value = '';
            if (file) run(() => importCovers(file), 'Import failed. Check the file and available storage.');
        };
        clear.onclick = () => {
            if (!confirm('Clear all cached beatmap images?')) return;
            run(async () => {
                document.dispatchEvent(new Event('mb-cache-clear'));
                await cache('readwrite', store => { store.clear(); });
            }, 'Could not clear the cache.');
        };
        document.addEventListener('mb-cache-size', updateSize);
        document.addEventListener('pointerdown', e => { if (!panel.hidden && !root.contains(e.target)) close(); });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && !panel.hidden) { close(); open.focus({preventScroll:true}); }
        });
        document.addEventListener('turbo:before-cache', () => { close(); root.remove(); });
        avatar.after(root);
    }

    function downloadCover(url, signal) {
        return new Promise((resolve, reject) => {
            const fail = () => reject(new Error('Cover unavailable'));
            const req = GM_xmlhttpRequest({
                method: 'GET', url, anonymous: true, responseType: 'arraybuffer', timeout: 12000,
                onload(r) {
                    const bytes = new Uint8Array(r.response);
                    if (r.status !== 200 || bytes.length > 1048576 || bytes[0] !== 255 || bytes[1] !== 216) return fail();
                    resolve(new Blob([bytes], { type: 'image/jpeg' }));
                },
                onerror: fail, ontimeout: fail, onabort: fail
            });
            signal.addEventListener('abort', () => { req.abort(); fail(); }, { once:true });
        });
    }
    // Serialize starts across profile tabs. Cache hits never wait for a slot.
    let nextStart = 0;
    async function requestCover(url, signal) {
        const start = async () => {
            const [hit] = await cachedCovers([url]).catch(() => []);
            if (hit) return hit;
            try { nextStart = Math.max(nextStart, Number(localStorage.getItem(cacheName)) || 0); } catch {}
            const wait = Math.min(1050, nextStart - Date.now());
            if (wait > 0) await new Promise(done => setTimeout(done, wait));
            signal.throwIfAborted();
            nextStart = Date.now() + 1050;
            try { localStorage.setItem(cacheName, String(nextStart)); } catch {}
            const blob = await downloadCover(url, signal);
            if (!signal.aborted) {
                await cache('readwrite', store => { store.put(blob, url); }).catch(() => {});
                document.dispatchEvent(new Event('mb-cache-size'));
            }
            return blob;
        };
        return navigator.locks ? navigator.locks.request(cacheName, {signal}, start) : start();
    }

    function mountCover(row, item) {
        if (!item.cover || row.querySelector('.mb-cover')) return;
        const cover = element('span', 'mb-cover');
        cover.dataset.cover = item.cover;
        if (item.preview && /^(?:https:)?\/\/b\.ppy\.sh\/preview\/\d+\.mp3(?:\?\d+)?$/.test(item.preview)) {
            // Let osu!'s delegated play handler own playback and the floating controls.
            cover.classList.add('js-audio--player');
            cover.dataset.audioUrl = item.preview;
            const button = element('button', 'js-audio--play');
            button.type = 'button';
            button.setAttribute('aria-label', 'Play or pause preview · ' + item.title);
            button.append(element('i', 'fas fa-play'));
            cover.append(button);
        }
        row.querySelector('.play-detail__icon--main')?.after(cover);
    }

    function coverLoader(list, signal) {
        const loaded = new Map(), failed = new Set();
        let pending = [], busy = false, version = 0, current, visible = [], nodes;
        function display(url, blob) {
            if (!loaded.has(url)) loaded.set(url, URL.createObjectURL(blob));
            for (const node of nodes.get(url) || []) {
                if (node.querySelector('img')) continue;
                const img = element('img', '');
                img.alt = '';
                img.src = loaded.get(url);
                node.prepend(img);
            }
        }
        async function drain() {
            if (busy) return;
            busy = true;
            while (pending.length && !signal.aborted) {
                const url = pending.shift();
                if (loaded.has(url) || failed.has(url)) continue;
                const job = current = new AbortController();
                job.url = url;
                try {
                    const blob = await requestCover(url, job.signal);
                    if (!job.signal.aborted) display(url, blob);
                } catch {
                    if (!job.signal.aborted) failed.add(url);
                } finally { current = null; }
            }
            busy = false;
        }
        async function refresh(items) {
            visible = items;
            nodes = new Map();
            for (const node of list.querySelectorAll('.mb-cover')) {
                const url = node.dataset.cover;
                if (!nodes.has(url)) nodes.set(url, []);
                nodes.get(url).push(node);
            }
            const token = ++version;
            const urls = [...new Set(items.map(item => item.cover).filter(Boolean))];
            pending = [];
            if (current && !urls.includes(current.url)) current.abort();
            const missing = [];
            for (const url of urls) {
                if (loaded.has(url)) display(url);
                else if (!failed.has(url)) missing.push(url);
            }
            if (!missing.length) return;
            const hits = await cachedCovers(missing).catch(() => []);
            if (token !== version || signal.aborted) return;
            missing.forEach((url, i) => {
                if (hits[i]) display(url, hits[i]);
                else pending.push(url);
            });
            drain();
        }
        function stop() { version++; pending = []; current?.abort(); }
        signal.addEventListener('abort', () => {
            stop();
            for (const src of loaded.values()) URL.revokeObjectURL(src);
        }, {once:true});
        document.addEventListener('mb-cache-clear', stop, {signal});
        document.addEventListener('mb-cache-import', () => {
            failed.clear();
            refresh(visible);
        }, {signal});
        return refresh;
    }

    async function mount(list, user, controller) {
        const { signal } = controller;
        const heading = list.previousElementSibling;
        const results = await getBest(user, signal);
        if (!results.size || signal.aborted || !list.isConnected) return;
        const totals = new Map();
        for (const { key } of results.values()) totals.set(key, (totals.get(key) || 0) + 1);
        const keys = [...totals.keys()].sort((a, b) => (a || 99) - (b || 99));
        const pref = readPrefs();
        let split = pref.split !== false;
        let selected = totals.has(pref.key) ? pref.key : keys[0];
        let count = FIRST;
        const radios = element('div', 'mb-switch');
        const tabs = element('div', 'mb-tabs');
        const headers = new Map();
        const nativeMore = () => list.querySelector(':scope > button.show-more-link');
        const more = nativeMore()?.cloneNode(true) || element('button', 'show-more-link', 'Show more');
        more.classList.add('mb-more');
        more.type = 'button';
        let waiting = false, timer, requestFrame, lastLoad = 0, timeout;
        const rows = () => [...list.querySelectorAll(':scope > .play-detail')];
        const update = () => {
            if (signal.aborted || requestFrame) return;
            requestFrame = requestAnimationFrame(() => {
                requestFrame = 0;
                try { draw(); } catch (err) { fail(err); }
            });
        };
        function fail(err) {
            if (!signal.aborted) {
                console.warn('[osu! Profile Tools] Restoring native scores.', err);
                controller.abort();
            }
        }
        const badge = heading.querySelector('.title__count');
        const toggle = element('button', 'mb-open');
        toggle.type = 'button';
        toggle.title = 'Best Performance settings';
        toggle.setAttribute('aria-label', toggle.title);
        toggle.setAttribute('aria-controls', 'mb-panel');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 4h4m4 0h8M2 10h10m4 0h2M2 16h3m4 0h9"/><circle cx="8" cy="4" r="2"/><circle cx="14" cy="10" r="2"/><circle cx="7" cy="16" r="2"/></svg>';

        const panel = element('div', 'mb-panel');
        panel.id = 'mb-panel';
        panel.hidden = true;
        panel.setAttribute('role', 'group');
        panel.setAttribute('aria-label', toggle.title);
        panel.innerHTML = `
            <div class="mb-line"></div>
            <div>
                <div class="mb-query">
                    <i class="fas fa-search" aria-hidden="true"></i>
                    <input type="text" aria-label="Date Parameters" placeholder="Date Parameters" spellcheck="false" autocomplete="off" title="Date Parameters&#10;Unit · Operator · Amount&#10;day(s), week(s), month(s), year(s)&#10;&lt;  &lt;=  &gt;  &gt;=&#10;Whole number from 0">
                    <button class="mb-clear" type="button" aria-label="Clear Score Date filter" hidden><i class="fas fa-times"></i></button>
                </div>
                <p class="mb-tip" hidden>Unit · Operator · Amount<br>day(s), week(s), month(s), year(s)<br>&lt; &nbsp; &lt;= &nbsp; &gt; &nbsp; &gt;=<br>Whole number from 0</p>
            </div>
            <label class="mb-order">Order by date
                <span class="mb-select">
                    <i class="fas" aria-hidden="true"></i>
                    <select aria-label="Order by date">
                        <option value="default">Default (PP)</option>
                        <option value="desc">Descending</option>
                        <option value="asc">Ascending</option>
                    </select>
                    <i class="fas fa-chevron-down" aria-hidden="true"></i>
                </span>
            </label>
            <div class="mb-custom">
                <label>Custom date format<input type="checkbox" role="switch"></label>
                <input type="text" aria-label="Date format" class="mb-format" spellcheck="false" autocomplete="off" placeholder="Date format" title="Year (required) · YYYY or YY&#10;Month · MM or M&#10;Day (requires month) · DD or D&#10;Any order. Use one separator throughout (/ - .).">
                <p class="mb-tip" hidden>Year (required) · YYYY or YY<br>Month · MM or M<br>Day (requires month) · DD or D<br>Any order. Use one separator throughout (/ - .).</p>
            </div>
            <div class="mb-custom mb-images"><label>Beatmap Images<input type="checkbox" role="switch"></label></div>
            <div class="mb-custom mb-grade"><label>Grade before accuracy<input type="checkbox" role="switch"></label></div>`;
        panel.prepend(radios, tabs);
        const empty = element('div', 'mb-empty', 'No matching scores');
        empty.hidden = true;
        const search = panel.querySelector('.mb-query input');
        const clear = panel.querySelector('.mb-clear');
        const order = panel.querySelector('select');
        const custom = panel.querySelector('[role=switch]');
        const images = panel.querySelector('.mb-images input');
        images.checked = pref.images === true;
        const grade = panel.querySelector('.mb-grade input');
        grade.checked = pref.grade === true;
        grade.addEventListener('change', save, {signal});
        const refreshCovers = coverLoader(list, signal);
        images.addEventListener('change', save, {signal});
        const field = panel.querySelector('.mb-format');
        const originalFormat = 'YYYY/MM/DD';
        let format = typeof pref.format === 'string' && parseFormat(pref.format) || originalFormat;
        let query = '';
        field.value = format;
        custom.checked = pref.custom === true;
        field.hidden = !custom.checked;
        order.value = ['asc','desc'].includes(pref.order) ? pref.order : 'default';

        function setOpen(open) {
            panel.hidden = !open;
            toggle.setAttribute('aria-expanded', String(open));
        }
        toggle.addEventListener('click', () => setOpen(panel.hidden), { signal });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && !panel.hidden) {
                setOpen(false);
                toggle.focus({ preventScroll: true });
            }
        }, { signal });
        function validate(input, ok) {
            input.setAttribute('aria-invalid', String(!ok));
            const tip = input === search ? panel.querySelector('.mb-tip') : panel.querySelector('.mb-custom .mb-tip');
            tip.hidden = ok;
        }
        function save() {
            const settings = { split, key: selected, order: order.value, custom: custom.checked, format,
                images: images.checked, grade: grade.checked };
            try { localStorage.setItem(PREF, JSON.stringify(settings)); } catch {}
            update();
        }
        function applyQuery() {
            clear.hidden = !search.value;
            const valid = !!datePredicate(search.value);
            validate(search, valid);
            if (!valid) return;
            query = search.value.trim();
            count = FIRST;
            update();
        }
        search.addEventListener('input', applyQuery, { signal });
        clear.addEventListener('click', () => {
            search.value = '';
            applyQuery();
            search.focus();
        }, { signal });
        order.addEventListener('change', () => { count = FIRST; save(); }, { signal });
        custom.addEventListener('change', () => {
            field.hidden = !custom.checked;
            field.value = format;
            validate(field, true);
            save();
        }, { signal });
        field.addEventListener('input', () => {
            const parsed = parseFormat(field.value);
            validate(field, !!parsed);
            if (parsed) { format = parsed; save(); }
        }, { signal });
        field.addEventListener('blur', () => {
            field.value = format;
            validate(field, true);
        }, { signal });

        function change(side, key) {
            split = side;
            selected = key;
            count = FIRST;
            save();
        }
        for (const side of [true, false]) {
            const option = element('label', '');
            const radio = element('input', '');
            radio.type = 'radio';
            radio.name = 'mania-best-view';
            radio.checked = side === split;
            radio.addEventListener('change', () => change(side, selected), { signal });
            option.append(radio, side ? 'Side by side' : 'Filter by keys');
            radios.append(option);
        }
        for (const key of keys) {
            const button = element('button', '', label(key));
            button.type = 'button';
            button.dataset.key = key;
            button.append(element('span', '', totals.get(key)));
            button.addEventListener('click', () => change(false, key), { signal });
            tabs.append(button);
            const header = element('div', 'mb-key', label(key));
            header.append(element('span', '', totals.get(key)));
            headers.set(key, header);
            list.append(header);
        }
        heading.classList.add('mb-head');
        heading.append(toggle, panel);
        list.setAttribute('data-mb-list', '');
        list.after(empty, more);
        more.addEventListener('click', () => { count += STEP; update(); }, { signal });

        // Keep osu!'s original React rows and menu handlers. Ask the native pager
        // for the next chunk only if the visible selection still needs rows.
        function fill() {
            if (waiting || timer || signal.aborted) return;
            const delay = Math.max(0, lastLoad + 1000 - Date.now());
            timer = setTimeout(() => {
                timer = 0;
                const button = nativeMore();
                if (!button) return fail(new Error('Native score pager ended early'));
                waiting = true;
                lastLoad = Date.now();
                timeout = setTimeout(() => fail(new Error('Native scores timed out')), 15000);
                if (!button.disabled) button.click();
            }, delay);
        }
        function place(node, column, row) {
            node.style.setProperty('--mb-col', column);
            node.style.setProperty('--mb-row', row);
        }
        function draw() {
            const width = list.clientWidth;
            if (!width) return;
            const narrow = window.innerWidth < 900;
            const gap = narrow ? 12 : 36;
            const columns = Math.min(keys.length, Math.max(1, Math.floor((width + gap) / (260 + gap))));
            const colWidth = (width - gap * (columns - 1)) / columns;
            list.style.setProperty('--mb-cols', columns);
            list.toggleAttribute('data-mb-grid', split);
            list.toggleAttribute('data-mb-grade', grade.checked);
            list.toggleAttribute('data-mb-compact', split && colWidth < 700);
            list.toggleAttribute('data-mb-small', split && colWidth < 408);
            const within = datePredicate(query);
            const groups = new Map(keys.map(key => [key, []]));
            for (const item of results.values()) {
                if (within(item.stamp)) groups.get(item.key).push(item);
            }
            // Count every match in the active view before Show more limits the rows.
            if (!split || query) {
                const matches = split
                    ? keys.reduce((sum, key) => sum + groups.get(key).length, 0)
                    : groups.get(selected).length;
                badge?.setAttribute('data-mb-count', matches + ' / ' + results.size);
            } else badge?.removeAttribute('data-mb-count');
            panel.querySelector('.mb-select i').className = 'fas fa-' +
                ({ default: 'sort', asc: 'arrow-up', desc: 'arrow-down' })[order.value];
            tabs.hidden = split;
            for (const button of tabs.children) {
                const key = Number(button.dataset.key);
                button.setAttribute('aria-pressed', String(key === selected));
                button.lastElementChild.textContent = groups.get(key).length;
            }

            const targets = new Map();
            let start = 1, hasMore = false;
            for (let i = 0; i < keys.length; i += columns) {
                const line = keys.slice(i, i + columns);
                line.forEach((key, index) => {
                    const header = headers.get(key);
                    const group = groups.get(key);
                    header.lastElementChild.textContent = group.length;
                    header.toggleAttribute('data-mb-away', !split);
                    place(header, index + 1, start);
                    if (!split && key !== selected) return;
                    if (order.value !== 'default') {
                        const sign = order.value === 'asc' ? 1 : -1;
                        group.sort((a, b) => sign * (a.stamp - b.stamp));
                    }
                    if (group.length > count) hasMore = true;
                    group.slice(0, count).forEach((item, rank) => {
                        targets.set(item.id, { column: index + 1, row: (split ? start : 0) + rank + 1 });
                    });
                });
                start += 1 + Math.min(count, Math.max(...line.map(key => groups.get(key).length)));
            }
            // CSS places the existing React nodes. Never detach a score or its menu.
            empty.hidden = targets.size !== 0;
            let available = 0;
            for (const row of rows()) {
                const id = scoreId(row);
                if (!results.has(id)) throw new Error('Profile scores changed during load');
                const position = targets.get(id);
                row.toggleAttribute('data-mb-away', !position);
                if (!position || !images.checked) row.querySelector('.mb-cover')?.remove();
                else mountCover(row, results.get(id));
                if (!position) continue;
                enableDifficultyTooltip(row, difficultySize);
                available++;
                place(row, position.column, position.row);
                row.toggleAttribute('data-mb-crowded', row.querySelectorAll('.mod').length > 3);
                const age = row.querySelector('.play-detail__time');
                if (age) {
                    if (custom.checked) age.dataset.mbDate = printDate(results.get(id).stamp, format);
                    else age.removeAttribute('data-mb-date');
                }
            }
            refreshCovers(images.checked ? [...targets]
                .sort(([,a], [,b]) => a.row - b.row || a.column - b.column)
                .map(([id]) => results.get(id)) : []);
            const missing = available < targets.size;
            more.hidden = !missing && !hasMore;
            more.disabled = missing;
            more.classList.toggle('show-more-link--loading', missing);
            if (missing) fill();
            else { clearTimeout(timer); timer = 0; }
        }

        // Let clicks reach the original score when the text fits. This also
        // prevents the site's tooltip being disabled on the next layout switch.
        const difficultySize = new ResizeObserver(entries => {
            for (const {target} of entries) {
                target.toggleAttribute('data-mb-clipped', target.scrollWidth > target.clientWidth);
            }
        });
        const additions = new MutationObserver(() => {
            clearTimeout(timeout);
            waiting = false;
            update();
        });
        additions.observe(list, {childList: true});
        let lastWidth = 0;
        const resize = new ResizeObserver(([entry]) => {
            if (lastWidth === entry.contentRect.width) return;
            lastWidth = entry.contentRect.width;
            update();
        });
        resize.observe(list);
        signal.addEventListener('abort', () => {
            additions.disconnect();
            difficultySize.disconnect();
            resize.disconnect();
            cancelAnimationFrame(requestFrame);
            clearTimeout(timeout);
            clearTimeout(timer);
            heading.classList.remove('mb-head');
            badge?.removeAttribute('data-mb-count');
            toggle.remove(); panel.remove(); more.remove(); empty.remove();
            for (const header of headers.values()) header.remove();
            for (const key of ['list', 'grid', 'compact', 'small', 'grade']) list.removeAttribute('data-mb-' + key);
            list.style.removeProperty('--mb-cols');
            for (const row of rows()) {
                const link = row.querySelector('.mb-difficulty');
                row.querySelector('.mb-cover')?.remove();
                if (link) link.replaceWith(...link.childNodes);
                row.removeAttribute('data-mb-away');
                row.removeAttribute('data-mb-crowded');
                row.style.removeProperty('--mb-col');
                row.style.removeProperty('--mb-row');
                row.querySelector('[data-mb-date]')?.removeAttribute('data-mb-date');
            }
        }, {once:true});
        update();
    }

    let active;
    const rootSelector = 'div[data-page-id="top_ranks"]';
    function unmount() {
        active?.controller.abort();
        active = null;
    }
    function scan() {
        if (!styles.isConnected) document.head.append(styles);
        attachCache();
        if (active?.list.isConnected && active.path === location.pathname) return;
        unmount();
        if (!/^\/users\/[^/]+(?:\/(?:mania|3))?\/?$/.test(location.pathname)) return;
        const root = document.querySelector(rootSelector);
        // Pinned, best, firsts. The section headings are localized.
        const list = root?.querySelectorAll('h3 + .play-detail-list')[1];
        if (!list?.querySelector('.play-detail') || list.hasAttribute('data-mb-list')) return;
        const raw = root.closest('[data-initial-data]')?.dataset.initialData;
        if (!raw) return;
        let data;
        try { data = JSON.parse(raw); } catch { return; }
        if (data.current_mode !== 'mania' || !Number.isSafeInteger(data.user?.id)) return;
        const controller = new AbortController();
        active = { list, controller, path: location.pathname };
        mount(list, data.user.id, controller).catch(err => {
            if (!controller.signal.aborted) {
                console.warn('[osu! Profile Tools] Using native scores.', err);
                controller.abort();
            }
        });
    }
    let pending = false;
    function schedule() {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => { pending = false; scan(); });
    }
    const observer = new MutationObserver(records => {
        if (active?.list.isConnected || (!active && !location.pathname.startsWith('/users/'))) return;
        if (active || records.some(r => [...r.addedNodes].some(n =>
            n.nodeType === 1 && (n.matches(rootSelector) || n.querySelector(rootSelector) || n.closest(rootSelector))
        ))) schedule();
    });
    observer.observe(document.documentElement, { childList:true, subtree:true });
    document.addEventListener('turbo:before-cache', unmount);
    document.addEventListener('turbo:load', schedule);
    document.addEventListener('turbo:render', schedule);
    window.addEventListener('pageshow', schedule);
    scan();
})();
