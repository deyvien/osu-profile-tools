// ==UserScript==
// @name         osu! Profile Tools
// @namespace    https://osu.ppy.sh/
// @version      1.2.5
// @homepageURL  https://github.com/deyvien/osu-profile-tools
// @description  Compare osu!mania best plays by key count, filter and sort by date, and customize date formats.
// @match        https://osu.ppy.sh/*
// @run-at       document-idle
// @grant        none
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
.mb-more:disabled { opacity:.6 }
@media (min-width: 900px) {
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
                results.set(id, { id, key: keysFor(score), stamp });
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
            </div>`;
        panel.prepend(radios, tabs);
        const empty = element('div', 'mb-empty', 'No matching scores');
        empty.hidden = true;
        const search = panel.querySelector('.mb-query input');
        const clear = panel.querySelector('.mb-clear');
        const order = panel.querySelector('select');
        const custom = panel.querySelector('[role=switch]');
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
            const settings = { split, key: selected, order: order.value, custom: custom.checked, format };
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
            for (const key of ['list', 'grid', 'compact', 'small']) list.removeAttribute('data-mb-' + key);
            list.style.removeProperty('--mb-cols');
            for (const row of rows()) {
                const link = row.querySelector('.mb-difficulty');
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
        if (active?.list.isConnected && active.path === location.pathname) return;
        unmount();
        if (!/^\/users\/[^/]+(?:\/(?:mania|3))?\/?$/.test(location.pathname)) return;
        if (!styles.isConnected) document.head.append(styles);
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
