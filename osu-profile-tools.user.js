// ==UserScript==
// @name         osu! Profile Tools
// @namespace    https://osu.ppy.sh/
// @version      1.8.2
// @homepageURL  https://github.com/deyvien/osu-profile-tools
// @description  Arrange osu!mania best scores, compare by key count and date, customize dates, cache covers and preview songs.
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
.mb-judgements { position:fixed; z-index:10000; display:flex; align-items:center; box-sizing:border-box; width:288px; height:48px; max-width:calc(100vw - 16px); padding:0 9px; border-radius:8px; background:hsl(var(--hsl-b5)); color:white; box-shadow:0 3px 13px #0008; pointer-events:none; line-height:1.2; font-family:Torus,sans-serif; font-size:min(11px,3.3vw) }
.mb-judgements::after { position:absolute; bottom:-6px; left:calc(var(--arrow) - 6px); width:12px; height:12px; content:""; background:inherit; transform:rotate(45deg) }
.mb-judgements[data-below]::after { top:-6px; bottom:auto }
.mb-judgements div { flex:1 1 56px; min-width:0; text-align:center }
.mb-judgements div+div { border-left:1px solid #ffffff18 }
.mb-judgements span { font-weight:600 }
.mb-judgements b { display:block; font-size:min(14px,4.3vw); font-weight:600; margin-top:2px }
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
.audio-player-floating .audio-player--main { border-radius:10px }
.audio-player--main .audio-player__button--prev { border-radius:10px 0 0 10px }
.audio-player--main .audio-player__autoplay-button { border-radius:0 10px 10px 0 }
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

/* Inline layout. The options and history stay in the existing settings panel. */
.mb-layout-tools {display:grid;gap:9px;border-top:1px solid #604f57;padding-top:14px}
.mb-layout-tools>div {display:grid;grid-template-columns:1fr 1fr;gap:8px}
.mb-layout-tools button,.mb-tray button {font:inherit;font-weight:600;border:none;border-radius:25px;color:white;cursor:pointer;line-height:1;display:flex;align-items:center;justify-content:center;gap:6px;padding:0;background:hsl(var(--hsl-b2));height:32px}
.mb-layout-tools button:enabled:hover,.mb-tray button:hover {background:hsl(var(--hsl-b1))}
.mb-layout-tools button:disabled {opacity:.45;cursor:default}
.mb-layout-tools .mb-edit {font-size:12px}
.mb-layout-tools .mb-edit[aria-pressed=true] {background:#573746;color:#ff98c6;box-shadow:inset 0 0 0 1px #b95888}
.mb-layout-tools .mb-apply {background:hsl(var(--hsl-h1));color:#281a21}
.mb-layout-tools .mb-apply:hover:enabled {background:#ff98c6}
.mb-layout-tools svg {width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round}
.mb-tray {position:absolute;top:2px;left:calc(100% + 65px);width:184px;z-index:12;background:hsl(var(--hsl-b4));border:1px solid transparent;border-radius:12px;padding:16px;line-height:1.25;font-size:15px;font-weight:600;color:white;text-align:left;pointer-events:auto}
.mb-tray button {width:100%;margin-top:7px;border-radius:6px;font-size:13px;font-weight:400;cursor:grab;touch-action:none}
.mb-tray[hidden],.mb-grips[hidden] {display:none!important}
.mb-tray.mb-over {border-color:#ff81b9}
@media(max-width:1479px){
 .mb-head.mb-editing {align-items:flex-start}
 .mb-head.mb-editing .mb-panel,.mb-head.mb-editing .mb-tray {position:relative;left:auto;right:auto;top:0;max-height:none;overflow:visible;box-shadow:none;flex:none;padding:12px;gap:8px}
 .mb-head.mb-editing .mb-panel {margin-left:12px}
 .mb-head.mb-editing .mb-tray {margin-left:8px}
}
/* osu! replaces the row's class list when its menu opens or closes.
   Use the mounted layout as the source of truth for custom rows. */
[data-mb-list] .play-detail:has(> .mb-layout) {display:flex;flex-direction:row;align-items:center;position:relative;min-width:0;min-height:43px}
.play-detail:has(> .mb-layout) > .play-detail__group--top,
.mb-layout + .play-detail__group--bottom :is(.play-detail__score-detail,.play-detail__mods-pp) {display:none!important}
.mb-layout + .play-detail__group--bottom {display:contents!important}
.mb-layout + .play-detail__group--bottom .play-detail__more {flex:none}
.mb-layout {display:grid;grid-template-columns:var(--mb-template);gap:6px;min-width:0;width:100%}
.mb-layout {position:relative;height:43px;flex:1 1 0;border-radius:10px;background:hsl(var(--hsl-b2));color:white;pointer-events:none}
.play-detail:hover .mb-layout {background:hsl(var(--hsl-b1))}
.mb-editing .mb-layout:empty:after {content:"Drop a field here";position:absolute;inset:0;display:grid;place-items:center;color:#bea9b3}
.mb-editing .mb-layout,.mb-grips,.mb-tray {touch-action:none;user-select:none;pointer-events:auto}
.play-detail:has(> .mb-layout > .mb-grips) {margin-top:27px!important}
/* Use the row's actual grid tracks, including the content-sized Date column. */
.mb-grips {display:contents}
.mb-grip {position:absolute;top:-26px;left:0;width:100%;height:24px;display:grid;place-items:center;background:none;border:0;cursor:grab;padding:0;min-width:0;color:#bba4b0}
.mb-grip:before {content:"";width:25px;max-width:100%;height:10px;background:radial-gradient(circle,currentColor 1.3px,transparent 1.6px) 0 0/5px 5px}
.mb-grip:hover {color:#ff81b9}
.mb-col,.mb-tier,.mb-field {min-width:0;display:flex;align-items:center}
.mb-col {flex-direction:column;justify-content:center;position:relative}
.mb-tier {gap:4px;height:19px;width:100%}
.mb-tier.mb-labels {gap:5px}
.mb-labels .mb-field[data-id=diff] {flex:0 1 auto!important}
.mb-date-column {min-width:var(--mb-date-width,0)}
.mb-field[data-id=date] {padding-left:10px;box-sizing:border-box;max-width:100%}
.mb-labels .mb-field[data-id=diff]:last-child {flex-grow:1!important}
.mb-tier:only-child {height:43px}
.mb-field {position:relative;justify-content:center;height:100%;color:white;overflow:hidden;border-radius:4px;line-height:1.1}
.mb-field[data-id=title],.mb-field[data-id=diff],.mb-field[data-id=date] {justify-content:flex-start}
.mb-col:first-child .mb-field:first-child:is([data-id=title],[data-id=diff]) {padding-left:10px}
.mb-field>* {min-width:0;max-width:100%;max-height:100%}
.mb-field :is(.play-detail__title,.play-detail__beatmap,.play-detail__time,.play-detail__weighted-pp,.play-detail__accuracy,.play-detail__pp-weight) {white-space:nowrap;text-overflow:ellipsis;overflow:hidden;margin:0;width:auto}
.mb-field .play-detail__title {display:block;font-size:14px;color:white;pointer-events:auto}
.mb-field .play-detail__time {pointer-events:auto}
.mb-field .play-detail__beatmap {display:block}
.mb-field .play-detail__icon--main {display:block!important;width:40px;height:30px;margin:0!important}
.mb-field .mb-cover {margin:0}
.mb-field .play-detail__mods {display:flex;align-items:center;justify-content:center;background:none;padding:0!important;pointer-events:auto}
.mb-field .mods {display:flex;flex-wrap:nowrap}
.mb-field .play-detail__pp {display:flex;align-items:center;justify-content:center;width:100%!important;padding:0 0 0 6px!important;height:100%;font-size:16px;pointer-events:auto}
.mb-field .play-detail__pp:before {width:7px}
.mb-field .play-detail__pp-weight {font-size:12px}
.mb-layout .mb-field .play-detail__time {margin:0}
.mb-layout .mb-field .mb-difficulty[data-mb-clipped] {pointer-events:auto}
.mb-editing .mb-field {cursor:grab}
.mb-editing .mb-field * {pointer-events:none!important}
.mb-editing .mb-layout:hover .mb-field {outline:1px solid #c999b388;outline-offset:-1px}
.mb-editing .mb-field:is(:hover,:focus-within) {outline:1px solid #ff81b9!important;outline-offset:-1px}
.mb-remove,.mb-field-settings {position:absolute;top:0;right:0;z-index:4;width:15px;height:15px;border:0;border-radius:4px;display:grid;place-items:center;padding:0;background:#382e33;color:#fff;font:15px/15px Arial,sans-serif;opacity:0;cursor:pointer}
.mb-editing .mb-field:is(:hover,:focus-within,.mb-configuring) :is(.mb-remove,.mb-field-settings) {pointer-events:auto!important;opacity:1}
.mb-remove:hover,.mb-field-settings:hover {color:#ff81b9}
.mb-field-settings {right:16px}
.mb-field-settings svg {width:12px;height:12px}
.mb-field-settings[aria-expanded=true] {color:#291921;background:hsl(var(--hsl-h1))}
.mb-editing .mb-field.mb-configuring {outline:1px solid #ff81b9;outline-offset:-1px}
.mb-field-panel {position:fixed;z-index:10000;display:flex;flex-direction:column;gap:7px;box-sizing:border-box;background:hsl(var(--hsl-b4));color:white;width:155px;padding:10px 13px 12px;box-shadow:0 3px 12px #0005;border-radius:10px;font-size:13px;line-height:1.35}
.mb-field-panel::after {content:'';position:absolute;left:calc(var(--arrow) - 5px);bottom:-5px;transform:rotate(45deg);background:inherit;width:10px;height:10px}
.mb-field-panel[data-below]::after {top:-5px;bottom:auto}
.mb-field-panel strong {font-size:14px;line-height:1.2;font-weight:600}
.mb-field-panel label {font:500 13px Torus,sans-serif;cursor:pointer;margin:0}
.mb-field-panel .mb-custom label:not(:has(:checked)) {color:#d3c6cb}
.mb-field-panel .mb-switch {display:flex;flex-direction:column;gap:8px}
.mb-field-panel .mb-switch label {font-size:13px}
.mb-field-panel .mb-by {display:flex;align-items:center;gap:6px;color:hsl(var(--hsl-f1))}
.mb-field-panel .mb-by:has(:checked) {color:white}
.mb-by input {appearance:none;display:grid;place-items:center;box-sizing:border-box;width:14px;height:14px;border:2px solid currentColor;border-radius:3px;margin:0;cursor:pointer}
.mb-by input:checked {background:hsl(var(--hsl-h1));border-color:hsl(var(--hsl-h1))}
.mb-by input:checked::after {content:'';width:5px;height:9px;box-sizing:border-box;border:solid hsl(var(--hsl-b5));border-width:0 2px 2px 0;transform:translateY(-1px) rotate(45deg)}
.mb-layout[data-artist] .mb-tier:not(:only-child):has([data-id=title]) {height:27px}
.mb-layout[data-artist] .mb-col:has([data-id=title]) .mb-tier:not(:only-child):not(:has([data-id=title])) {height:15px}
.mb-layout[data-artist] .mb-field .play-detail__title {display:flex;flex-direction:column;max-width:100%;line-height:14px}
.mb-layout[data-artist] .play-detail__title > :is(.mb-song,.play-detail__artist) {display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;margin:0}
.mb-layout[data-artist] .play-detail__title > .play-detail__artist {font-size:12px;line-height:13px}
.mb-layout[data-artist=above] .play-detail__artist {order:-1}
.mb-title-tip.qtip {position:fixed;display:block;width:max-content;max-width:min(280px,calc(100vw - 16px));pointer-events:none;z-index:15001}
.mb-title-tip::after {content:'';position:absolute;left:calc(var(--arrow) - 5px);bottom:-8px;background:inherit;width:10px;height:8px;clip-path:polygon(0 0,100% 0,50% 100%)}
.mb-title-tip[data-below]::after {top:-8px;transform:rotate(180deg)}
.mb-title-tip .qtip-content {overflow-wrap:anywhere}
.mb-lifted {opacity:.45}
.mb-field.mb-target {outline:2px solid #ff81b9!important;outline-offset:-2px}
.mb-layout-line,.mb-layout-ghost {position:fixed;z-index:100000;pointer-events:none!important;background:#ff81b9;border-radius:4px}
.mb-layout-line:before,.mb-layout-line:after {content:"";position:absolute;width:7px;height:7px;background:inherit;border-radius:50%;left:-2px;top:-2px}
.mb-layout-line:after {top:calc(100% - 5px);left:calc(100% - 5px)}
.mb-layout-ghost {display:flex;align-items:center;justify-content:center;overflow:hidden;max-width:260px;padding:4px 8px;min-height:30px;border:1px solid #ff81b9;background:#54454c;box-shadow:0 4px 14px #0006;color:white;font:14px Torus,sans-serif}
.mb-layout-ghost * {pointer-events:none!important}
.mb-layout-ghost .mb-remove {display:none}
.mb-layout-ghost .mb-field {height:32px}
.mb-layout-ghost .mb-col {width:100%}
[data-mb-compact] .mb-layout {gap:3px}
[data-mb-compact] .mb-tier {gap:2px}
[data-mb-compact] .mb-tier.mb-labels:has(> [data-id=date]:last-child) {gap:0}
[data-mb-compact] .mb-layout .mb-field :is(.play-detail__title,.play-detail__accuracy,.play-detail__weighted-pp) {font-size:13px}
[data-mb-compact] .mb-layout .mb-field .play-detail__pp {font-size:14px}
[data-mb-compact] .mb-field .play-detail__icon--main {width:29px}
[data-mb-compact] .mb-field .mod {font-size:16px}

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
                results.set(id, { id, key: keysFor(score), stamp, statistics: score.statistics,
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

    // osu!'s qTip waits 90 ms on entry, then uses jQuery fadeTo(90)
    // with swing easing on both edges. Keep the same queue semantics in
    // the userscript sandbox without needing access to the page's jQuery.
    function scoreHover(list, signal, gap, build) {
        const delay = 90, duration = 90;
        const tips = new Map();
        let active, timer;
        function fade(state, entering) {
            const start = Date.now();
            function step() {
                const progress = Math.max(0, Math.min(1, (Date.now() - start) / duration));
                const swing = 0.5 - Math.cos(progress * Math.PI) / 2;
                state.tip.style.opacity = entering ? swing : 1 - swing;
                if (progress < 1) state.frame = requestAnimationFrame(step);
                else if (state.queue.length) fade(state, state.queue.shift());
                else {
                    state.frame = 0;
                    if (!entering) {
                        state.tip.remove();
                        tips.delete(state.target);
                    }
                }
            }
            step();
        }
        function transition(state, entering) {
            if (state.frame) state.queue.push(entering);
            else fade(state, entering);
        }
        function hide() {
            if (!active) return;
            const state = timer ? null : tips.get(active);
            clearTimeout(timer);
            timer = 0;
            active = null;
            if (state) transition(state, false);
        }
        function show(target) {
            if (active === target) return;
            hide();
            active = target;
            timer = setTimeout(() => {
                timer = 0;
                const rect = target.getBoundingClientRect();
                if (!rect.width || !rect.height || list.classList.contains('mb-editing')) return;
                const previous = tips.get(target);
                if (previous) return transition(previous, true);
                const tip = build(target);
                if (!tip) return;
                tip.setAttribute('role', 'tooltip');
                tip.style.opacity = 0;
                document.body.append(tip);
                const center = rect.left + rect.width / 2;
                const left = Math.max(8, Math.min(center - tip.offsetWidth / 2, document.documentElement.clientWidth - tip.offsetWidth - 8));
                const above = rect.top - tip.offsetHeight - gap;
                tip.toggleAttribute('data-below', above < 8);
                tip.style.left = Math.round(left) + 'px';
                tip.style.top = Math.round(above < 8 ? rect.bottom + gap : above) + 'px';
                tip.style.setProperty('--arrow', Math.round(center - left) + 'px');
                const state = {target, tip, queue:[], frame:0};
                tips.set(target, state);
                fade(state, true);
            }, delay);
        }
        for (const event of ['pointerleave','pointercancel','click']) list.addEventListener(event, hide, {signal});
        window.addEventListener('scroll', hide, {signal, capture:true, passive:true});
        window.addEventListener('blur', hide, {signal});
        window.addEventListener('resize', hide, {signal});
        document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); }, {signal});
        signal.addEventListener('abort', () => {
            clearTimeout(timer);
            for (const {tip,frame} of tips.values()) {
                cancelAnimationFrame(frame);
                tip.remove();
            }
            tips.clear();
        }, {once:true});
        return {show,hide};
    }

    function attachJudgements(list, results, enabled, signal) {
        const {show,hide} = scoreHover(list, signal, 12, grade => {
            const stats = results.get(scoreId(grade.closest('.play-detail')))?.statistics;
            if (!stats) return;
            const tip = element('aside', 'mb-judgements');
            for (const name of ['Perfect','Great','Good','OK','Meh','Miss']) {
                const key = name.toLowerCase();
                const cell = element('div', '');
                const count = element('b', '', (stats[key] ?? 0).toLocaleString('en-US'));
                cell.append(element('span', 'score-stats__stat-row--hit-' + key, name), count);
                tip.append(cell);
            }
            return tip;
        });
        // Grades can sit behind osu!'s score link. Hit-test the visible grade
        // without intercepting clicks or changing the row's stacking order.
        list.addEventListener('pointermove', e => {
            if (!enabled.checked || e.buttons || e.pointerType === 'touch' || list.classList.contains('mb-editing')) return hide();
            const row = e.target.closest('.play-detail');
            const grade = row?.querySelector('.play-detail__icon--main .score-rank');
            if (!grade) return hide();
            const rect = grade.getBoundingClientRect();
            if (!rect.width || !rect.height || e.clientX < rect.left || e.clientX >= rect.right ||
                e.clientY < rect.top || e.clientY >= rect.bottom) return hide();
            show(grade);
        }, { signal, passive:true });
        return hide;
    }

    function difficultyLabel(original, key) {
        if (!key) return original;
        const prefix = /^\s*(?:\[\s*(\d{1,2})\s*k\s*\]|\(\s*(\d{1,2})\s*k\s*\)|(\d{1,2})\s*k(?=\s|[-:|]))\s*(?:[-:|]\s*)?/i.exec(original);
        if (!prefix || Number(prefix[1] || prefix[2] || prefix[3]) !== key) return original;
        return original.slice(prefix[0].length).trim() || original;
    }

    function enableDifficultyTooltip(row, observer, key) {
        const name = row.querySelector('.play-detail__beatmap');
        const score = row.querySelector('.play-detail__bg-link[href]');
        if (!name || !score || !name.textContent.trim()) return;
        // osu!'s own hover handler checks overflow on this class. Preserve the
        // score link underneath the label, including middle and modified clicks.
        let link = name.querySelector('.mb-difficulty');
        if (!link) {
            if (name.childElementCount) return;
            link = element('a', 'mb-difficulty u-ellipsis-overflow');
            link.href = score.href;
            link.tabIndex = -1;
            link.dataset.fullName = name.textContent;
            link.append(...name.childNodes);
            name.append(link);
            observer.observe(link);
        }
        const text = difficultyLabel(link.dataset.fullName, key);
        if (link.textContent !== text) link.firstChild.nodeValue = text;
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

    // Each layout contains ordered columns, each with one or two rows of field IDs.
    // Keep React's original nodes so links, time tooltips, audio and menus still work.
    function createLayoutEditor({ list, heading, panel, signal, pref, images, update, save }) {
        const fields = {
            grade: ['Grade', '.play-detail__icon--main', 56, 30],
            cover: ['Cover', '.mb-cover', 64, 39],
            title: ['Title by Artist', '.play-detail__title', 354, 122],
            diff: ['Difficulty', '.play-detail__beatmap', 178, 64],
            date: ['Date', '.play-detail__time', 108, 60],
            mods: ['Mods', '.play-detail__mods', 74, 48],
            acc: ['Accuracy', '.play-detail__accuracy', 72, 51],
            weighted: ['Weighted PP', '.play-detail__weighted-pp', 82, 45],
            weight: ['Weight (%)', '.play-detail__pp-weight', 151, 96],
            pp: ['PP', '.play-detail__pp', 101, 58]
        };
        const single = id => [[id]];
        const label = id => fields[id][0];
        function valid(columns) {
            if (!Array.isArray(columns) || !columns.every(c => Array.isArray(c) && c.length && c.length <= 2 &&
                c.every(r => Array.isArray(r) && r.length && r.every(id => typeof id === 'string' && Object.hasOwn(fields, id))))) return false;
            const ids = columns.flat(2);
            return new Set(ids).size === ids.length;
        }
        function defaults(legacyGrade = false) {
            const columns = [[['title'], ['diff','date']], single('mods'), [['acc','weighted'], ['weight']], single('pp')];
            if (images.checked) columns.unshift(single('cover'));
            columns.splice(legacyGrade ? columns.length - 2 : 0, 0, single('grade'));
            return columns;
        }
        // Convert the former standalone grade preference to a normal layout.
        let saved = valid(pref.columns) ? pref.columns : pref.grade === true ? defaults(true) : null;
        let draft = null, drag = null;
        let savedAgo = pref.showAgo !== false;
        let savedArtist = ['above','below'].includes(pref.artistPosition) ? pref.artistPosition : 'inline';
        let artist = savedArtist;
        let savedBy = pref.showBy !== false, showBy = savedBy;
        const past = [], future = [], mounted = new Map();
        const tools = element('div', 'mb-layout-tools mb-custom');
        tools.innerHTML = `
            <label>Layout Editor<input type="checkbox" role="switch" class="mb-layout-enabled"></label>
            <button type="button" class="mb-edit" aria-pressed="false"><svg viewBox="0 0 18 18" aria-hidden="true"><rect x="1.5" y="2.5" width="15" height="13" rx="2"/><path d="M7 3v12M7 9h9"/></svg>Layout Editor (WYSIWYG)</button>
            <div class="mb-actions" hidden><button type="button">Cancel</button><button type="button" class="mb-apply">Apply</button></div>
            <div class="mb-history" hidden>
                <button type="button" title="Ctrl + Z"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 4 3 9l5 5M3 9h8q6 0 6 7"/></svg>Undo</button>
                <button type="button" title="Ctrl + Y"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m12 4 5 5-5 5m5-5H9q-6 0-6 7"/></svg>Redo</button>
            </div>`;
        panel.append(tools);
        const [edit, cancel, apply, undo, redo] = tools.querySelectorAll('button');
        const enabled = tools.querySelector('.mb-layout-enabled');
        enabled.checked = pref.layoutEnabled !== false;
        edit.hidden = !enabled.checked;
        // Removing a cover in the editor must not change the standard view.
        let standardImages = images.checked;
        const tray = element('aside','mb-tray');
        tray.hidden = true;
        heading.append(tray);
        const line = element('div','mb-layout-line'), ghost = element('div','mb-layout-ghost');
        const current = () => enabled.checked ? (draft ?? saved) : null;
        const datePanel = element('div', 'mb-field-panel');
        datePanel.innerHTML = '<strong>Date</strong><div class="mb-custom"><label>Show “ago”<input type="checkbox" role="switch"></label></div>';
        const ago = datePanel.querySelector('input');
        const titlePanel = element('div','mb-field-panel');
        titlePanel.innerHTML = `<strong>Title by Artist</strong><div class="mb-switch" role="radiogroup" aria-label="Artist position">
                <label><input type="radio" name="mb-artist" value="inline">Inline</label>
                <label><input type="radio" name="mb-artist" value="above">Above title</label>
                <label><input type="radio" name="mb-artist" value="below">Below title</label>
            </div>
            <label class="mb-by"><input type="checkbox">Show “by”</label>`;
        const byCheckbox = titlePanel.querySelector('.mb-by input');
        const fieldPanels = {date:datePanel, title:titlePanel};
        const showAgo = () => !enabled.checked || (draft ? ago.checked : savedAgo);
        let anchor, openPanel;
        function closeSettings() {
            if (!anchor) return;
            anchor.setAttribute('aria-expanded','false');
            anchor.parentElement?.classList.remove('mb-configuring');
            openPanel.remove();
            openPanel = null;
            anchor = null;
        }
        function positionSettings() {
            if (!anchor) return;
            const r = anchor.getBoundingClientRect();
            if (!r.width || r.bottom < 0 || r.top > innerHeight) return closeSettings();
            const center = r.left + r.width / 2;
            const left = Math.max(8, Math.min(center - 101, document.documentElement.clientWidth - openPanel.offsetWidth - 8));
            const above = r.top - openPanel.offsetHeight - 23;
            openPanel.toggleAttribute('data-below', above < 8);
            openPanel.style.left = Math.round(left) + 'px';
            openPanel.style.top = Math.round(above < 8 ? r.bottom + 10 : above) + 'px';
            openPanel.style.setProperty('--arrow', Math.round(center - left) + 'px');
        }
        function addFieldSettings(cell,id) {
            const button = element('button','mb-field-settings');
            button.type = 'button';
            button.setAttribute('aria-label',label(id)+' settings');
            button.setAttribute('aria-expanded','false');
            button.append(heading.querySelector('.mb-open svg').cloneNode(true));
            button.onclick = () => {
                const wasOpen = button === anchor;
                closeSettings();
                if (wasOpen) return;
                anchor = button;
                button.setAttribute('aria-expanded','true');
                cell.classList.add('mb-configuring');
                openPanel = fieldPanels[id];
                document.body.append(openPanel);
                positionSettings();
            };
            cell.append(button);
        }
        document.addEventListener('pointerdown', e => {
            if (anchor && !anchor.contains(e.target) && !openPanel.contains(e.target)) closeSettings();
        }, {capture:true, signal});
        window.addEventListener('scroll', positionSettings, {passive:true,signal});
        window.addEventListener('resize', positionSettings, {signal});
        const snapshot = () => ({columns:draft, showAgo:ago.checked, artist, showBy});
        ago.onchange = () => {
            past.push({...snapshot(), showAgo:!ago.checked});
            future.length = 0;
            syncControls();
        };
        titlePanel.onchange = e => {
            past.push(snapshot());
            if (e.target === byCheckbox) showBy = byCheckbox.checked;
            else artist = e.target.value;
            future.length = 0;
            syncControls();
        };
        const showCover = () => current()?.flat(2).includes('cover') ?? standardImages;
        images.checked = showCover();
        enabled.onchange = () => {
            if (!enabled.checked) close(false);
            edit.hidden = !enabled.checked;
            images.checked = showCover();
            save();
        };
        function syncControls() {
            byCheckbox.checked = showBy;
            titlePanel.querySelector('input[value="' + artist + '"]').checked = true;
            for (const group of tools.querySelectorAll('div')) group.hidden = !draft;
            edit.setAttribute('aria-pressed', String(!!draft));
            heading.classList.toggle('mb-editing', !!draft);
            list.classList.toggle('mb-editing', !!draft);
            images.disabled = !!draft;
            undo.disabled = !past.length;
            redo.disabled = !future.length;
            tray.replaceChildren();
            const unused = draft ? Object.keys(fields).filter(id =>
                (id !== 'cover' || images.checked || saved) && !draft.flat(2).includes(id)) : [];
            tray.hidden = !unused.length;
            if (unused.length) tray.append('Unused boxes');
            for (const id of unused) {
                const button = element('button','mb-unused',label(id));
                button.type = 'button';
                button.dataset.id = id;
                tray.append(button);
            }
            update();
        }
        function close(commit) {
            if (!draft) return;
            closeSettings();
            finish();
            if (commit) {
                saved = draft;
                savedAgo = ago.checked;
                savedArtist = artist;
                savedBy = showBy;
                images.checked = saved.flat(2).includes('cover');
            }
            draft = null;
            artist = savedArtist;
            showBy = savedBy;
            past.length = future.length = 0;
            syncControls();
            if (commit) save();
        }
        edit.onclick = () => {
            if (!enabled.checked) return;
            if (draft) return close(false);
            draft = saved ?? defaults();
            ago.checked = savedAgo;
            syncControls();
        };
        cancel.onclick = () => close(false);
        apply.onclick = () => close(true);
        function history(from, to) {
            if (!draft || !from.length || drag) return;
            to.push(snapshot());
            const entry = from.pop();
            draft = entry.columns;
            ago.checked = entry.showAgo;
            artist = entry.artist;
            showBy = entry.showBy;
            syncControls();
        }
        undo.onclick = () => history(past, future);
        redo.onclick = () => history(future, past);
        function changeCover() {
            standardImages = images.checked;
            if (!enabled.checked || !saved || draft) return;
            const cols = saved.map(c => c.map(r => r.filter(id => id !== 'cover')).filter(r => r.length)).filter(c => c.length);
            if (images.checked) cols.splice(cols[0]?.[0][0] === 'grade' ? 1 : 0, 0, single('cover'));
            saved = cols;
        }
        // The box hugs its own label. Only the grid track is shared across
        // visible scores so the next column starts at the same position.
        function alignDates() {
            let widest = 0;
            for (const cell of list.querySelectorAll('.mb-date-column .mb-field')) {
                widest = Math.max(widest, cell.getBoundingClientRect().width);
            }
            const width = widest ? Math.ceil(widest) + 'px' : '';
            if (list.style.getPropertyValue('--mb-date-width') !== width) {
                list.style.setProperty('--mb-date-width', width);
            }
            positionSettings();
        }
        const dateSize = new ResizeObserver(alignDates);
        // The site caches the first hovered label on its original link. Keep
        // that link intact for Inline, and derive each custom view from it.
        const originalTitles = new WeakMap();
        function setTitle(root, position, includeBy) {
            const original = originalTitles.get(root);
            if (position === 'inline' && includeBy) {
                if (original) {
                    root.querySelector('.play-detail__title')?.replaceWith(original);
                    originalTitles.delete(root);
                }
                delete root.dataset.artist;
                delete root.dataset.hideBy;
                return;
            }
            if (original && (root.dataset.artist || 'inline') === position && root.hasAttribute('data-hide-by') === !includeBy) return;
            const currentLink = root.querySelector('.play-detail__title');
            const source = original || currentLink;
            if (!currentLink || !source.querySelector('.play-detail__artist')) return;
            const link = source.cloneNode(true);
            for (const attr of ['data-hasqtip','aria-describedby','data-orig-title','title']) link.removeAttribute(attr);
            const credit = link.querySelector('.play-detail__artist');
            if (!includeBy) credit.textContent = credit.textContent.replace(/^by\s+/i,'');
            if (position !== 'inline') {
                const text = [...link.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
                if (!text) return;
                text.replaceWith(element('span','mb-song',text.textContent));
                link.classList.remove('u-ellipsis-overflow');
                root.dataset.artist = position;
            } else delete root.dataset.artist;
            root.toggleAttribute('data-hide-by', !includeBy);
            originalTitles.set(root,source);
            currentLink.replaceWith(link);
        }
        // A stacked title can truncate either line. Match the two lines in the row.
        const titleHover = scoreHover(list, signal, 8, link => {
            const lines = [link.querySelector('.mb-song'),link.querySelector('.play-detail__artist')];
            if (!lines.some(line => line.scrollWidth > line.clientWidth)) return;
            if (link.closest('.mb-layout').dataset.artist === 'above') lines.reverse();
            const tip = element('div','mb-title-tip qtip qtip-default tooltip-default');
            const content = element('div','qtip-content');
            for (const line of lines) content.append(element('div','',line.textContent.trim()));
            tip.append(content);
            return tip;
        });
        list.addEventListener('pointerover', e => {
            const link = e.target.closest('.mb-layout[data-artist] .play-detail__title');
            if (link && !draft && e.pointerType !== 'touch' && !link.contains(e.relatedTarget)) titleHover.show(link);
        }, {signal});
        list.addEventListener('pointerout', e => {
            const link = e.target.closest('.mb-layout[data-artist] .play-detail__title');
            if (link && !link.contains(e.relatedTarget)) titleHover.hide();
        }, {signal});
        function restore(row) {
            const existing = mounted.get(row);
            if (!existing) return;
            setTitle(existing.root, 'inline', true);
            const date = existing.root.querySelector('.mb-date-column .mb-field');
            if (date) dateSize.unobserve(date);
            if (anchor && existing.root.contains(anchor)) closeSettings();
            for (const [placeholder, node] of existing.nodes) {
                if (node.isConnected || existing.root.contains(node)) placeholder.replaceWith(node);
                else placeholder.remove();
            }
            existing.root.remove();
            mounted.delete(row);
        }
        function prepare(row, key) {
            const existing = mounted.get(row);
            if (existing && (existing.key !== key || !existing.root.isConnected)) restore(row);
        }
        function render(row, key, withGrip, compact) {
            const columns = current();
            if (!columns) return;
            if (mounted.has(row)) return setTitle(mounted.get(row).root, artist, showBy);
            const root = element('div','mb-layout');
            const nodes = [];
            mounted.set(row,{root, nodes, key});
            const size = id => fields[id][compact ? 3 : 2];
            const controls = element('div','mb-grips');
            const widths = [];
            for (const [index, column] of columns.entries()) {
                const weight = Math.max(...column.map(t => t.reduce((sum,id) => sum+size(id),0)));
                const singleField = column.length === 1 && column[0].length === 1 ? column[0][0] : null;
                const dateOnly = singleField === 'date';
                const coverAfterDate = singleField === 'cover' && root.lastElementChild?.classList.contains('mb-date-column');
                widths.push(dateOnly || coverAfterDate ? 'max-content' : 'minmax(0,' + weight + 'fr)');
                const group = element('div','mb-col');
                if (dateOnly) group.classList.add('mb-date-column');
                group.dataset.col = index;
                if (withGrip) {
                    const grip = element('button','mb-grip');
                    grip.type = 'button';
                    grip.setAttribute('aria-label', 'Move column ' + column.flat().map(label).join(' + '));
                    grip.dataset.col = index;
                    grip.style.gridColumn = (index + 1) + ' / span 1';
                    controls.append(grip);
                }
                for (const tier of column) {
                    const band = element('div','mb-tier');
                    if (tier.length === 2 && tier.includes('diff') && tier.includes('date')) {
                        band.classList.add('mb-labels');
                    }
                    for (const id of tier) {
                        const cell = element('div','mb-field');
                        cell.dataset.id = id;
                        cell.style.flex = id === 'date' ? '0 0 auto' : size(id) + ' 1 0';
                        if (dateOnly) dateSize.observe(cell);
                        const part = row.querySelector(fields[id][1]);
                        if (part) {
                            const mark = document.createComment('mb-' + id);
                            part.replaceWith(mark);
                            nodes.push([mark, part]);
                            cell.append(part);
                        }
                        if (draft) {
                            if (fieldPanels[id]) addFieldSettings(cell,id);
                            const remove = element('button','mb-remove','×');
                            remove.type = 'button';
                            remove.setAttribute('aria-label','Move '+label(id)+' to Unused boxes');
                            remove.onclick = () => move({id,col:index},{type:'remove'});
                            cell.append(remove);
                        }
                        band.append(cell);
                    }
                    group.append(band);
                }
                root.append(group);
            }
            if (withGrip && columns.length) root.append(controls);
            root.style.setProperty('--mb-template',widths.join(' '));
            setTitle(root, artist, showBy);
            row.querySelector('.play-detail__group--bottom').before(root);
        }
        function targetAt(x, y) {
            if (!tray.hidden && tray.contains(document.elementFromPoint(x,y))) {
                return drag.col < 0 ? null : {type:'remove'};
            }
            const row = [...list.querySelectorAll('.mb-layout')].find(el => {
                const r = el.getBoundingClientRect();
                return x >= r.left-8 && x <= r.right+8 && y >= r.top-(el.querySelector('.mb-grips') ? 26 : 1) && y < r.bottom+1;
            });
            if (!row) return null;
            if (!draft.length) return {type:'insert',gap:0,empty:row};
            const rowRect=row.getBoundingClientRect();
            const cols=[...row.querySelectorAll(':scope > .mb-col')];
            const bounds=cols.map(n=>n.getBoundingClientRect());
            const edges=bounds.map((r,i)=>i?(bounds[i-1].right+r.left)/2:r.left);
            edges.push(rowRect.right);
            const gap=edges.reduce((a,n,i)=>Math.abs(x-n)<Math.abs(x-edges[a])?i:a,0);
            const i=bounds.findIndex(r=>x>=r.left&&x<=r.right);
            const inGap=i<0;
            // Give the top border a catch area on both sides, including the gap below a grip.
            // Resolve field hits before the column strip so a near miss cannot move a column.
            const tier=inGap?null:[...cols[i].querySelectorAll('.mb-tier')].find(row=>{
                const r=row.getBoundingClientRect();
                const top=row.previousElementSibling?r.top:r.top-10;
                return y>=top && (row.nextElementSibling ? y<r.bottom : y<=r.bottom+5);
            });
            // A gap inside a row belongs to the adjacent fields. Only the space
            // between entire columns creates a new column.
            const halfGap = tier ? parseFloat(getComputedStyle(tier).columnGap) / 2 : 0;
            const tile=tier&&[...tier.children].find(n=>{
                const r=n.getBoundingClientRect();
                return x>=r.left-(n.previousElementSibling?halfGap:0)&&x<=r.right+(n.nextElementSibling?halfGap:0);
            });
            const r=tile?.getBoundingClientRect();
            const above=tile&&y<=r.top+r.height*.25;
            const below=tile&&y>=r.bottom-r.height*.25;
            const sideZone=tile && Math.min(32,Math.max(12,r.width*.22));
            const beside=tile && !above && !below && (x<=r.left+sideZone||x>=r.right-sideZone);
            const singleGrip=drag.whole && drag.id && (above||below||(beside&&draft[i].length===2));
            if(inGap||(drag.whole&&!singleGrip)||(!tile&&y<rowRect.top)){
                if(drag.col!==-1&&(drag.whole||draft[drag.col].flat().length===1)&&(gap===drag.col||gap===drag.col+1))return null;

                return {type:'insert',gap,bar:[edges[gap]-1.5,rowRect.top,3,rowRect.height]};
            }
            if(!tile||tile.dataset.id===drag.id)return null;
            const id=tile.dataset.id, col=draft[i];
            if(beside){
                // Either tier can accept a neighbor if the opposite tier survives the move.
                if(!col.some(row => !row.includes(id) && row.some(field => field !== drag.id)))return null;
                const before=x<r.left+r.width/2;
                const neighbour=before?tile.previousElementSibling:tile.nextElementSibling;
                if(neighbour?.dataset.id===drag.id)return null;
                const edge=before?r.left:r.right;
                const lineX=edge+(neighbour?(before?-halfGap:halfGap):(before?2:-2));
                return {type:'beside',col:i,id,before,tile,
                        
                        bar:[lineX-1.5,r.top+3,3,r.height-6]};
            }
            if(above||below){
                const same=i===drag.col;
                const remaining=col.map(row => row.filter(v=>v!==drag.id)).filter(row => row.length);
                const mark=[r.left,(above?r.top:r.bottom)-1.5,r.width,3];
                // A two-box stack can be reversed directly. A full two-row group trades
                // individual positions, keeping unrelated fields in their original slots.
                if(remaining.length===1 && (col.length===1||col.flat().length===2)){
                    if(same&&col.length===2&&col[above?0:1].includes(drag.id))return null;

                    return {type:'stack',col:i,above,
                            bar:[bounds[i].left,mark[1],bounds[i].width,3]};
                }
                if(same&&col.length===2&&col[above?1:0].includes(drag.id)&&col[above?0:1].includes(id)){
                    return {type:'swap',id,tile,bar:mark};
                }
            }
            // An unused field has no original slot to receive a displaced field.
            if (drag.col < 0) return null;
            return {type:'swap',id,tile};
        }
        function move(source,dest) {
            if(!draft||drag || (dest.type === 'swap' && source.col < 0))return;
            const columns=draft.map(c=>c.map(row => row.slice()));
            if(dest.type==='swap'){
                for(const col of columns)for(const row of col)for(let k=0;k<row.length;k++){
                    if(row[k]===source.id)row[k]=dest.id;
                    else if(row[k]===dest.id)row[k]=source.id;
                }
            }else{
                const from=columns[source.col];
                const lifted=source.whole?from:single(source.id);
                // Work against the original column slots until the insertion is complete.
                if(source.col!==-1)columns[source.col]=source.whole?[]:from.map(row => row.filter(id=>id!==source.id)).filter(row => row.length);
                if(dest.type==='insert')columns.splice(dest.gap,0,lifted);
                else if(dest.type==='beside'){
                    // Resolve by field after lifting, since removing the source can collapse a row.
                    const row=columns[dest.col].find(row => row.includes(dest.id));
                    row.splice(row.indexOf(dest.id)+(dest.before?0:1),0,source.id);
                }
                else if(dest.type==='stack'){
                    const to=columns[dest.col];
                    to.splice(dest.above?0:1,0,[source.id]);
                }
            }
            const next=columns.filter(col => col.length);
            if(!valid(next)||JSON.stringify(next)===JSON.stringify(draft))return;
            past.push(snapshot());
            future.length=0;
            draft=next;
            syncControls();
        }
        function clearHint() {
            tray.classList.remove('mb-over');
            line.remove();
            drag?.target?.classList.remove('mb-target');
        }
        function begin(e) {
            if (!draft || drag || e.button !== 0 || !e.isPrimary || e.target.closest('.mb-remove,.mb-field-settings')) return;
            const el = e.target.closest('.mb-field,.mb-unused,.mb-grip');
            if (!el) return;
            e.preventDefault();
            const whole = el.classList.contains('mb-grip');
            const col = Number((whole ? el : el.closest('.mb-col'))?.dataset.col ?? -1);
            const source = whole ? el.closest('.mb-layout').children[col] : el;
            const ids = whole ? draft[col].flat() : [el.dataset.id];
            drag = { id: ids.length === 1 ? ids[0] : null,
                whole, col, source, pointer:e.pointerId, x:e.clientX, y:e.clientY, owner:e.currentTarget };
            drag.owner.setPointerCapture(e.pointerId);
        }
        function hint(e) {
            if (!drag || drag.pointer !== e.pointerId) return;
            const x = e.clientX, y = e.clientY;
            if (!drag.started) {
                if (Math.hypot(x-drag.x,y-drag.y) < 4) return;
                drag.started = true;
                const copy = drag.source.cloneNode(true);
                copy.querySelectorAll('.mb-remove,.mb-field-settings').forEach(n => n.remove());
                // Exclude the transient clone from osu!'s playlist and tooltip handlers.
                copy.querySelectorAll('.js-audio--player,.js-timeago').forEach(n => n.classList.remove('js-audio--player','js-timeago'));
                ghost.replaceChildren(copy);
                ghost.style.width = Math.min(260,Math.max(65,drag.source.offsetWidth+12))+'px';
                document.body.append(ghost);
                drag.source.classList.add('mb-lifted');
            }
            clearHint();
            const dest = targetAt(x,y);
            ghost.style.left = Math.min(innerWidth-ghost.offsetWidth-8,x+14)+'px';
            ghost.style.top = Math.min(innerHeight-ghost.offsetHeight-8,y+14)+'px';
            if (dest?.type === 'remove') tray.classList.add('mb-over');
            drag.target = dest?.tile || dest?.empty;
            drag.target?.classList.add('mb-target');
            if (dest?.bar) {
                const [left,top,width,height] = dest.bar;
                Object.assign(line.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
                document.body.append(line);
            }
        }
        function finish(e) {
            if (!drag || (e?.pointerId != null && drag.pointer !== e.pointerId)) return;
            const source = drag;
            const dest = source.started && e?.type === 'pointerup' ? targetAt(e.clientX,e.clientY) : null;
            clearHint();
            drag = null;
            if (source.owner.hasPointerCapture(source.pointer)) source.owner.releasePointerCapture(source.pointer);
            source.source.classList.remove('mb-lifted');
            ghost.remove();
            if (dest) move(source,dest);
        }
        for (const host of [list,tray]) {
            host.addEventListener('pointerdown',begin,{signal});
            host.addEventListener('pointermove',hint,{signal});
            for (const type of ['pointerup','pointercancel','lostpointercapture']) host.addEventListener(type,finish,{signal});
        }
        list.addEventListener('click', e => {
            if (draft && e.target.closest('.mb-layout') && !e.target.closest('.mb-remove,.mb-field-settings')) {
                e.preventDefault();
                e.stopPropagation();
            }
        },{capture:true,signal});
        window.addEventListener('blur',finish,{signal});
        document.addEventListener('keydown', e => {
            if (anchor && e.key === 'Escape') {
                e.preventDefault();
                anchor.focus({preventScroll:true});
                closeSettings();
                return;
            }
            if (!draft || (!openPanel?.contains(e.target) && e.target.closest('input,textarea,select,[contenteditable]'))) return;
            const key = e.key.toLowerCase();
            if (key === 'escape' && drag) {
                e.preventDefault();
                finish();
            } else if ((e.ctrlKey || e.metaKey) && !e.altKey && ['z','y'].includes(key)) {
                e.preventDefault();
                if (key === 'y' || e.shiftKey) redo.click();
                else undo.click();
            }
        },{signal});
        signal.addEventListener('abort', () => {
            closeSettings();
            dateSize.disconnect();
            list.style.removeProperty('--mb-date-width');
            finish();
            for (const row of mounted.keys()) restore(row);
            tray.remove();
            heading.classList.remove('mb-editing');
            list.classList.remove('mb-editing');
        },{once:true});
        return { close, changeCover, prepare, render, showCover, showAgo, current, alignDates,
            editing: () => !!draft,
            preferences: () => ({layoutEnabled: enabled.checked, columns: saved, images: standardImages,
                showAgo:savedAgo, artistPosition:savedArtist, showBy:savedBy}) };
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
        const views = new Map([['default','Default'], ['split','Side by side'], ['filter','Filter by keys']]);
        let view = views.has(pref.view) ? pref.view :
            pref.split === true ? 'split' : pref.split === false ? 'filter' : 'default';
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
            <div class="mb-custom mb-hover"><label>Judgement Hover<input type="checkbox" role="switch"></label></div>`;
        panel.prepend(radios, tabs);
        const empty = element('div', 'mb-empty', 'No matching scores');
        empty.hidden = true;
        const search = panel.querySelector('.mb-query input');
        const clear = panel.querySelector('.mb-clear');
        const order = panel.querySelector('select');
        const custom = panel.querySelector('[role=switch]');
        const images = panel.querySelector('.mb-images input');
        images.checked = pref.images === true;
        const hover = panel.querySelector('.mb-hover input');
        hover.checked = pref.judgementHover === true;
        const hideJudgements = attachJudgements(list, results, hover, signal);
        hover.addEventListener('change', save, {signal});
        const layout = createLayoutEditor({list,heading,panel,signal,pref,images,update,save});
        const refreshCovers = coverLoader(list, signal);
        images.addEventListener('change', () => { layout.changeCover(); save(); }, {signal});
        const field = panel.querySelector('.mb-format');
        const originalFormat = 'YYYY/MM/DD';
        let format = typeof pref.format === 'string' && parseFormat(pref.format) || originalFormat;
        let query = '';
        field.value = format;
        custom.checked = pref.custom === true;
        field.hidden = !custom.checked;
        order.value = ['asc','desc'].includes(pref.order) ? pref.order : 'default';

        function setOpen(open) {
            if (!open) layout.close(false);
            panel.hidden = !open;
            toggle.setAttribute('aria-expanded', String(open));
        }
        toggle.addEventListener('click', () => setOpen(panel.hidden), { signal });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && !e.defaultPrevented && !panel.hidden) {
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
            const settings = { view, key: selected, order: order.value, custom: custom.checked, format,
                judgementHover: hover.checked, ...layout.preferences() };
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

        function change(mode, key) {
            view = mode;
            selected = key;
            count = FIRST;
            save();
        }
        for (const [mode, name] of views) {
            const option = element('label', '');
            const radio = element('input', '');
            radio.type = 'radio';
            radio.name = 'mania-best-view';
            radio.value = mode;
            radio.checked = mode === view;
            radio.addEventListener('change', () => change(mode, selected), { signal });
            option.append(radio, name);
            radios.append(option);
        }
        for (const key of keys) {
            const button = element('button', '', label(key));
            button.type = 'button';
            button.dataset.key = key;
            button.append(element('span', '', totals.get(key)));
            button.addEventListener('click', () => change('filter', key), { signal });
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
        // Keep osu!'s <time> intact for live relative updates and its full-date tooltip.
        function displayShortDate(age) {
            const text = age.querySelector('time')?.textContent.trim();
            if (text && /\s+ago$/i.test(text)) age.dataset.mbDate = text.replace(/\s+ago$/i, '');
            else age.removeAttribute('data-mb-date');
        }
        const relativeDates = new MutationObserver(records => {
            for (const record of records) {
                const target = record.target;
                const age = (target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement)?.closest('.play-detail__time');
                if (age) displayShortDate(age);
            }
        });
        function draw() {
            hideJudgements();
            const width = list.clientWidth;
            if (!width) return;
            const narrow = window.innerWidth < 900;
            const gap = narrow ? 12 : 36;
            const columns = Math.min(keys.length, Math.max(1, Math.floor((width + gap) / (260 + gap))));
            const colWidth = (width - gap * (columns - 1)) / columns;
            const split = view === 'split';
            list.style.setProperty('--mb-cols', columns);
            list.toggleAttribute('data-mb-grid', split);
            list.toggleAttribute('data-mb-compact', split && colWidth < 700);
            list.toggleAttribute('data-mb-small', split && colWidth < 408);
            const within = datePredicate(query);
            const groups = new Map(keys.map(key => [key, []]));
            // Filter and sort once so the combined list keeps osu!'s ordering across keys.
            const combined = [...results.values()].filter(item => within(item.stamp));
            if (order.value !== 'default') {
                const sign = order.value === 'asc' ? 1 : -1;
                combined.sort((a,b) => sign * (a.stamp - b.stamp));
            }
            for (const item of combined) groups.get(item.key).push(item);
            // Count every match in the active view before Show more limits the rows.
            if (view === 'filter' || query) {
                const matches = view === 'filter' ? groups.get(selected).length : combined.length;
                badge?.setAttribute('data-mb-count', matches + ' / ' + results.size);
            } else badge?.removeAttribute('data-mb-count');
            panel.querySelector('.mb-select i').className = 'fas fa-' +
                ({ default: 'sort', asc: 'arrow-up', desc: 'arrow-down' })[order.value];
            tabs.hidden = view !== 'filter';
            for (const button of tabs.children) {
                const key = Number(button.dataset.key);
                button.setAttribute('aria-pressed', String(key === selected));
                button.lastElementChild.textContent = groups.get(key).length;
            }

            const targets = new Map();
            let start = 1, hasMore = false;
            if (!split) {
                for (const header of headers.values()) header.setAttribute('data-mb-away','');
                const scores = view === 'default' ? combined : groups.get(selected);
                hasMore = scores.length > count;
                scores.slice(0,count).forEach((item, rank) => {
                    targets.set(item.id, {column:1, row:rank+1});
                });
            }
            for (let i = 0; split && i < keys.length; i += columns) {
                const line = keys.slice(i, i + columns);
                line.forEach((key, index) => {
                    const header = headers.get(key);
                    const group = groups.get(key);
                    header.lastElementChild.textContent = group.length;
                    header.removeAttribute('data-mb-away');
                    place(header, index + 1, start);
                    if (group.length > count) hasMore = true;
                    group.slice(0, count).forEach((item, rank) => {
                        targets.set(item.id, { column: index + 1, row: start + rank + 1 });
                    });
                });
                start += 1 + Math.min(count, Math.max(...line.map(key => groups.get(key).length)));
            }
            // CSS places the existing React nodes. Never detach a score or its menu.
            empty.hidden = targets.size !== 0;
            const compact = list.hasAttribute('data-mb-compact');
            const showCover = layout.showCover();
            relativeDates.disconnect();
            const shorten = !custom.checked && !layout.showAgo();
            const layoutKey = JSON.stringify([layout.current(),layout.editing(),compact]);
            const firstByColumn = new Map();
            if (layout.editing()) {
                for (const [id, pos] of targets) {
                    if (!firstByColumn.has(pos.column)) firstByColumn.set(pos.column,id);
                }
            }
            let available = 0;
            for (const row of rows()) {
                const id = scoreId(row);
                if (!results.has(id)) throw new Error('Profile scores changed during load');
                const position = targets.get(id);
                row.toggleAttribute('data-mb-away', !position);
                const withGrip = !!position && firstByColumn.get(position.column) === id;
                const signature = layoutKey + withGrip;
                layout.prepare(row, position ? signature : null);
                if (!position || !showCover) row.querySelector('.mb-cover')?.remove();
                else mountCover(row, results.get(id));
                if (!position) continue;
                enableDifficultyTooltip(row, difficultySize, view === 'default' ? 0 : results.get(id).key);
                available++;
                place(row, position.column, position.row);
                row.toggleAttribute('data-mb-crowded', row.querySelectorAll('.mod').length > 3);
                const age = row.querySelector('.play-detail__time');
                if (age) {
                    if (custom.checked) age.dataset.mbDate = printDate(results.get(id).stamp, format);
                    else if (shorten) {
                        displayShortDate(age);
                        relativeDates.observe(age, {subtree:true,childList:true,characterData:true});
                    }
                    else age.removeAttribute('data-mb-date');
                }
                layout.render(row, signature, withGrip, compact);
            }
            layout.alignDates();
            refreshCovers(showCover ? [...targets]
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
            relativeDates.disconnect();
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
                row.querySelector('.mb-cover')?.remove();
                if (link) {
                    link.firstChild.nodeValue = link.dataset.fullName;
                    link.replaceWith(...link.childNodes);
                }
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
