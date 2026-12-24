#!/usr/bin/env node
// 界面检查，配合 SKILL.md 第 9 节。用法（写文件名就行，会自己起一个临时网址；也可以写 http://localhost:3000/）：
//   node check.mjs index.html                                   手机上的工具、列表
//   node check.mjs index.html --kind board '?empty=1' '#3'      看板；后面是要另外查的状态，写网址后缀
//   --kind：app 默认 | list 列表、工单、后台 | board 看板 | form 表单 | site 落地页 | read 阅读      --out 目录：截图放哪，默认 ./check
// 需要 Playwright：npm i -D playwright && npx playwright install chromium
// 结果三种：过 / 不过（必须改）/ 看看（多半要改，不改要说得出理由）。最后一行是结论。
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
const USAGE = `用法：node check.mjs <index.html 或网址> [--kind app|list|board|form|site|read] [--out check] [状态…]
  --kind   app 手机上的工具（默认）；list 列表、工单、后台（先看 1280×800，会点开一行看多没多出东西）；board 看板；form 表单、预订；site 落地页；read 阅读
  --size   先看多大的屏，比如手机上用的列表写 --kind list --size 393x852
  状态     要另外查的样子，写网址后缀：'?empty=1' '?data=worst' '#3'
查什么：首屏字数和控件数、重复的话、套话、对比度、点击区、切掉和盖住的字、320 到 1280 各种宽度、深色、动效时长和属性、
        横滑能不能停准、安全区、字号和圆角种类、报错和丢失的文件。结论在最后一行，截图拼在 check/总图.png。
不用读这个脚本的源码，每条「不过」都写了是哪里、标准是多少。`;
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
if (args.includes('--help') || args.includes('-h')) { console.log(USAGE); process.exit(0); }
const kind = take('--kind', 'app'), OUT = take('--out', 'check'), SIZE = take('--size', ''), [target, ...states] = args;
/** 每类界面的标准：首屏字数（合格、上限）、控件数（合格、上限）、先看多大的屏 */
const RULE = { app: [45, 80, 4, 6, [393, 852]], list: [130, 200, 6, 9, [1280, 800]], board: [110, 170, 5, 8, [1280, 800]], form: [60, 100, 3, 5, [393, 852]], site: [70, 120, 3, 5, [393, 852]], read: [260, 420, 4, 6, [393, 852]] }[kind];
if (!target || !RULE) { console.error(USAGE); process.exit(2); }
let chromium;
for (const from of [import.meta.url, join(process.cwd(), 'x.js')]) { try { ({ chromium } = createRequire(from)('playwright')); break; } catch {} }
if (!chromium) { console.error('先装 Playwright：npm i -D playwright && npx playwright install chromium'); process.exit(2); }
/** 给的是文件：在它的目录上起一个只有本机能看到的临时网址，查完就停 */
async function serve(path) {
  const file = resolve(path.replace(/^file:\/\//, '')), page = existsSync(file) && statSync(file).isDirectory() ? join(file, 'index.html') : file;
  if (!existsSync(page)) { console.error(`没有这个文件：${page}`); process.exit(2); }
  const root = dirname(page), MIME = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', mp3: 'audio/mpeg', mp4: 'video/mp4' };
  const server = createServer((q, r) => { try { let f = normalize(join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (f !== root && !f.startsWith(root.endsWith(sep) ? root : root + sep)) throw 0; if (statSync(f).isDirectory()) f = join(f, 'index.html'); const body = readFileSync(f); r.writeHead(200, { 'content-type': MIME[extname(f).slice(1).toLowerCase()] ?? 'application/octet-stream' }); r.end(body); } catch { r.writeHead(404); r.end(); } });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return `http://127.0.0.1:${server.address().port}/${encodeURIComponent(basename(page))}`;
}
const url = /^https?:/.test(target) ? target : await serve(target);
if (SIZE) { RULE[4] = SIZE.split('x').map(Number); if (kind === 'list' && RULE[4][0] < 860) RULE.splice(0, 2, 90, 140); }
const [W1, W2, C1, C2, MAIN] = RULE;
mkdirSync(OUT, { recursive: true });
let bad = 0, soft = 0;
const say = (level, name, detail = '') => { if (level === '不过') bad++; if (level === '看看') soft++; console.log(`${level === '过' ? '  过  ' : level === '不过' ? '✗ 不过' : '? 看看'}  ${name}${detail ? '：' + detail : ''}`); };
const judge = (n, ok, warn, name, text) => say(n <= ok ? '过' : n <= warn ? '看看' : '不过', name, text);
const list = (a, n = 4) => a.slice(0, n).join('；') + (a.length > n ? `；还有 ${a.length - n} 处` : '');

const browser = await chromium.launch();
const problems = new Set();
async function open(size, extra = '', opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1, hasTouch: true, isMobile: size[0] < 860, ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.add('脚本报错 ' + e.message.slice(0, 120)));
  page.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) problems.add(`${r.status()} ${r.url().slice(0, 120)}`); });
  await page.goto(url + extra, { waitUntil: 'load' });
  await page.waitForTimeout(opts.wait ?? 1200);
  await page.evaluate(LIB);
  return page;
}
// ── 页面里用的小工具 ──
const LIB = `window.__ui = (() => {
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), seenColor = {}; // 浏览器会原样返回 oklch()，统一画出来再读成 RGB
  const rgba = (c) => { if (seenColor[c]) return seenColor[c]; pen.clearRect(0, 0, 1, 1); pen.fillStyle = '#000'; pen.fillStyle = c; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; return (seenColor[c] = [d[0], d[1], d[2], d[3] / 255]); };
  const shown = (el) => { const v = getComputedStyle(el); if (v.visibility !== 'visible' || v.display === 'none') return false; for (let e = el; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.06) return false; return true; };
  const box = (r, el) => { let l = Math.max(0, r.left), t = Math.max(0, r.top), R = Math.min(innerWidth, r.right), b = Math.min(innerHeight, r.bottom); for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (/(hidden|clip|auto|scroll)/.test(s.overflowX + s.overflowY)) { const q = e.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); b = Math.min(b, q.bottom); } if (s.position === 'fixed') break; } return { l, t, r: R, b, w: R - l, h: b - t }; };
  const css = document.createElement('style'); css.textContent = '*{pointer-events:auto!important}';
  const solid = (e) => { const c = getComputedStyle(e), a = rgba(c.backgroundColor); return +c.opacity > 0.6 && (a[3] > 0.6 || c.backgroundImage !== 'none' || /^(IMG|VIDEO|CANVAS)$/.test(e.tagName)); };
  const onTop = (el, x, y) => { document.head.append(css); const all = document.elementsFromPoint(x, y); css.remove(); for (const e of all) { if (e === el || el.contains(e) || e.contains(el)) return true; if (solid(e)) return false; } return false; };
  const hits = (el, x, y) => { const e = document.elementFromPoint(x, y); return !!e && (e === el || el.contains(e) || e.contains(el)); };
  const texts = () => { const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { const s = n.data.replace(/\\s+/g, ' ').trim(), el = n.parentElement; if (!s || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName) || !shown(el)) continue; const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (!r.width) continue; const v = box(r, el), c = getComputedStyle(el), full = v.w >= r.width * 0.6 && v.h >= r.height * 0.6; out.push({ s, el, r, v, seen: v.w > 4 && v.h > 4 && full && onTop(el, v.l + v.w / 2, v.t + v.h / 2), size: parseFloat(c.fontSize), weight: +c.fontWeight, color: rgba(c.color) }); } for (const x of out) { const y = out.find((y) => y !== x && !y.drop && y.s === x.s && Math.abs(y.r.left - x.r.left) < 2 && Math.abs(y.r.top - x.r.top) < 2); if (y) { x.twin = y.twin = true; (x.seen && !y.seen ? y : x).drop = true; } } return out.filter((x) => !x.drop); }; // 同样的字叠在同一处（水上一份、水里一份）：只算一份，不量对比度
  const count = (s) => (s.match(/[\\u3400-\\u9fff]/g) || []).length + (s.replace(/[\\u3400-\\u9fff]/g, ' ').match(/[A-Za-z0-9:.,%°\\/–-]+/g) || []).length;
  const taps = () => [...document.querySelectorAll('a[href],button,input,select,textarea,summary,[role=button],[role=slider],[role=checkbox],[role=tab],[role=switch],[onclick]')].filter((e) => { if (!shown(e) || e.disabled) return false; const r = e.getBoundingClientRect(), v = box(r, e); return r.width > 0 && v.w > r.width * 0.5 && v.h > r.height * 0.5; });
  const name = (e) => (e.getAttribute('aria-label') || e.textContent || e.className || e.tagName).toString().replace(/\\s+/g, ' ').trim().slice(0, 14) || e.tagName;
  return { shown, box, onTop, hits, texts, count, taps, name, rgba };
})()`;

console.log(`\n${target}（${kind}）\n\n一、少：首屏 ${MAIN.join('×')}`);
const page = await open(MAIN);
const first = await page.evaluate((kind) => {
  const { texts, count, taps, name } = __ui, legal = '[class*=credit],[id*=credit],[class*=attrib]', t = texts().filter((x) => x.seen && !x.el.closest(legal)), a = taps().filter((e) => !e.closest(legal) && !(e.closest('[role=slider],[role=radiogroup]') && !e.matches('[role=slider]')));
  // 一排同样的东西算内容（条目、日期、地图上的点）；一排动作词算按钮；导航栏整个算一个
  const verb = /^(开始|了解|添加|新建|查看|筛选|排序|设置|编辑|删除|分享|导出|下载|保存|提交|取消|登录|注册|更多|全部|返回|下一|上一|刷新|搜索|购买|立即|预订|确认|完成|记录|get|learn|start|view|edit|add|delete|save|share|more|buy|sign|log)/i;
  const kinds = new Map(); for (const e of a) { const nav = e.closest('nav,[role=tablist]'), mates = e.parentElement ? [...e.parentElement.children].filter((x) => x.className === e.className && x.tagName === e.tagName) : [e], row = mates.length >= 3 && mates.filter((m) => verb.test(name(m)) || !name(m)).length < mates.length / 2; const inLi = e.closest('li,tr,[role=listitem]'), many = inLi && inLi.parentElement.children.length >= 3; const k = nav ?? (row ? e.parentElement : many ? inLi.parentElement : Symbol()); (kinds.get(k) ?? kinds.set(k, []).get(k)).push(name(e)); }
  const all = [...kinds], solo = all.filter(([k]) => typeof k === 'symbol' || k.matches('nav,[role=tablist]')).map(([k, v]) => (typeof k === 'symbol' ? v[0] : `导航（${v.length} 项）`)), group = all.filter(([k]) => typeof k !== 'symbol' && !k.matches('nav,[role=tablist]')).map(([, v]) => `「${v[0]}」等 ${v.length} 个`);
  const seen = {}, twice = []; for (const x of t) for (const n of x.s.match(/[¥￥]?\d[\d:.,]*\s?(?:km|m|米|公里|分钟|分|小时|天|次|人|页|元|万|度|%|°)?/g) || []) { const k = n.replace(/\s/g, ''), b = kind === 'form' && x.el.closest('button,[role=button]'); if (k.length < 3 || (b && __ui.rgba(getComputedStyle(b).backgroundColor)[3] > 0.9)) continue; /* 表单的主按钮把选好的结果再说一遍，是对的 */ if (seen[k] && seen[k] !== x.el) twice.push(k); seen[k] = x.el; }
  // 重复的词：整页里同一个短词出现三次以上，先考虑换图标。挨得近：同一句话 240px 内出现两次
  const word = (x) => x.s.replace(/[：:·,，。]/g, '').trim(), ok = (w) => w.length >= 2 && w.length <= 8 && !/^[\d\s.:%/–-]+$/.test(w) && /[A-Za-z\u3400-\u9fff]/.test(w), all0 = texts().filter((x) => !x.el.closest(legal)), tally = {}; for (const x of all0) if (ok(word(x))) tally[word(x)] = (tally[word(x)] ?? 0) + 1;
  const again = Object.entries(tally).filter(([, n]) => n >= 3).sort((p, q) => q[1] - p[1]).map(([w, n]) => `「${w}」${n} 次`), close = []; for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) if (ok(word(t[i])) && word(t[i]) === word(t[j]) && tally[word(t[i])] < 3 && Math.hypot(t[i].r.left - t[j].r.left, t[i].r.top - t[j].r.top) < 240) close.push(`「${word(t[i])}」`);
  const main = t.map((x) => x.size).sort((p, q) => q - p), solid = [...document.querySelectorAll('button,a[href],[role=button]')].filter((e) => { if (!__ui.shown(e)) return false; const r = e.getBoundingClientRect(), m = __ui.rgba(getComputedStyle(e).backgroundColor), v = __ui.box(r, e); return r.width > 60 && r.height > 30 && v.h > 10 && v.w > 30 && m[3] > 0.8 && 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2] < 170 && e.textContent.trim(); }).map(name);
  return { n: t.reduce((s, x) => s + count(x.s), 0), long: [...t].sort((p, q) => count(q.s) - count(p.s)).slice(0, 3).map((x) => x.s.slice(0, 24)), solo, group, twice: [...new Set(twice)], again, close: [...new Set(close)], items: t.length, big: main[0], base: main[Math.floor(main.length / 2)], solid };
}, kind);
judge(first.n, W1, W2, '首屏字数', `${first.n} 字（≤${W1} 合格）。最长的：${first.long.join(' / ')}`);
judge(first.solo.length, C1, C2, '首屏控件', `${first.solo.length} 个（≤${C1} 合格）：${first.solo.join('、') || '无'}${first.group.length ? `。另有内容条目：${first.group.join('、')}` : ''}`);
say(first.twice.length ? '看看' : '过', '首屏没有重复的数字', list(first.twice));
say(first.close.length ? '看看' : '过', '挨得近的地方不说两遍', list(first.close));
say(first.again.length ? '看看' : '过', '没有反复出现的词（出现三次以上先换图标）', list(first.again));
if (first.items >= 6) say(first.big >= first.base * 1.8 ? '过' : '看看', '有主次：最大的字至少是常见字的 1.8 倍', `最大 ${first.big}px，常见 ${first.base}px`);
say(new Set(first.solid).size > 1 && kind !== 'read' ? '看看' : '过', '实心按钮最多一个', new Set(first.solid).size > 1 ? list([...new Set(first.solid)]) : '');
await page.screenshot({ path: `${OUT}/${MAIN.join('x')}.png` });

console.log('\n二、文案（整页，包括没展开的）');
const copy = await page.evaluate(() => { const all = [...document.querySelectorAll('body *')].filter((e) => !/^(SCRIPT|STYLE)$/.test(e.tagName)).flatMap((e) => [...e.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()).map((n) => n.data.trim())); return [...new Set(all)]; });
const has = (re) => copy.filter((s) => re.test(s)).map((s) => s.slice(0, 18));
const EMOJI = /(?![©®™↔-⇿])\p{Extended_Pictographic}/u;
say(has(EMOJI).length ? '不过' : '过', '没有拿表情当图标', list(has(EMOJI)));
const LEAK = /\bundefined\b|\bNaN\b|\bnull\b|\[object |\{\{|\$\{/;
say(has(LEAK).length ? '不过' : '过', '没有漏出 undefined、NaN、没填上的占位', list(has(LEAK)));
const SHORT = copy.join('').match(/[\u3400-\u9fff]/g)?.length > 20 ? /\d\s?(?:h|hr|hrs|min|mins|d|days?|hours?)(?![a-z])/ : /(?!)/;
say(has(SHORT).length ? '看看' : '过', '中文界面的单位写中文（1.5h → 90 分，4d → 4 天）', list(has(SHORT)));
const TEACH = /点击|点一下|轻触|轻点|点按|长按|(左右|上下)(滑|拖)|向[上下左右](滑|拖)|滑动(查看|切换|屏幕)|按住(拖|不放)/;
say(has(TEACH).length ? '不过' : '过', '没有教人操作的字', has(TEACH).length ? `${list(has(TEACH))}。删掉，改成一眼能看出来能点、能滑` : '');
const FLUFF = /请输入您|欢迎(使用|来到)|一站式|赋能|轻松(搞定|实现|管理)|尽享|开启.{0,4}之旅|探索更多|了解更多|智能化|全方位|不仅.*(而且|更)|！/;
say(has(FLUFF).length ? '看看' : '过', '没有套话', list(has(FLUFF)));
const wordy = copy.filter((s) => s.length > 28).map((s) => s.slice(0, 18) + '…');
say(wordy.length ? '看看' : '过', '句子都不超过 28 字', wordy.length ? `${wordy.length} 句：${list(wordy, 3)}` : '');

console.log('\n三、看得清、点得准');
async function look(page, label) {
  const info = await page.evaluate(() => { const { texts, taps, name, box, hits } = __ui; return {
    text: texts().filter((x) => x.seen && !x.twin).map(({ s, v, size, weight, color }) => ({ s: s.slice(0, 12), v, size, weight, color })),
    cut: texts().filter((x) => x.r.left > -1 && x.r.right < innerWidth + 1).filter((x) => { for (let e = x.el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e), q = e.getBoundingClientRect(); if (/(auto|scroll)/.test(s.overflowX)) return false; if (/(hidden|clip)/.test(s.overflowX) && q.width > 8 && (x.r.right > q.right + 3 || x.r.left < q.left - 3)) return true; } return false; }).map((x) => x.s.slice(0, 14)),
    small: taps().filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (e.closest('[role=slider]') && e.getAttribute('role') !== 'slider') return false; if (e.tagName === 'A' && s.display === 'inline' && e.parentElement.textContent.trim().length > e.textContent.trim().length + 4) return false; if (e.closest('[class*=credit],[id*=credit],[class*=attrib]')) return false; return r.width < 43.5 || r.height < 43.5; }).map((e) => `${name(e)} ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`),
    // 弹性布局里被旁边挤到宽度为零的字：页面上看不见，也不会报错
    gone: [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e), room = r.width - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); return room < 4 && r.height > 8 && r.top < innerHeight && r.bottom > 0 && e.scrollWidth > e.clientWidth + 8 && __ui.shown(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()); }).map((e) => e.textContent.trim().slice(0, 14)),
    // 横滑的一行里，选中的放大或上移后被容器切掉一条边
    nick: [...document.querySelectorAll('body *')].filter((e) => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 20 && __ui.shown(e); }).flatMap((row) => { const q = row.getBoundingClientRect(); return [...row.querySelectorAll('*')].filter((e) => { if (!e.textContent.trim() && !e.matches('img,video,button,a') && !e.querySelector('img,video,svg')) return false; /* 纯装饰的层，本来就要裁 */ const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (r.width < 30 || r.height < 24 || r.right < 0 || r.left > innerWidth || (__ui.rgba(s.backgroundColor)[3] < 0.05 && s.borderTopWidth === '0px' && s.backgroundImage === 'none')) return false; const up = q.top - r.top, down = r.bottom - q.bottom; return (up > 1 && up < 18) || (down > 1 && down < 18 && row.scrollHeight <= row.clientHeight + 18); }).slice(0, 1).map((e) => `${name(e)} 被切掉一条边`); }),
    // 三个以上一样大的小卡片，每个就一个图标加几个字
    grid: [...document.querySelectorAll('body *')].filter((box) => { const c = [...box.children].filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 90 && r.height > 60 && r.height < 260 && parseFloat(s.borderTopLeftRadius) > 5 && (__ui.rgba(s.backgroundColor)[3] > 0.05 || s.borderTopWidth !== '0px') && e.querySelector('svg,img') && e.textContent.trim().length < 40 && !e.matches('button,a') && !e.querySelector('button,a,input,select'); }); return c.length >= 3 && new Set(c.map((e) => Math.round(e.getBoundingClientRect().width / 6))).size === 1; }).map((e) => `${e.children.length} 个：${[...e.children].slice(0, 3).map((x) => x.textContent.replace(/\s+/g, '').slice(0, 8)).join('、')}`),
    covered: taps().filter((e) => { const v = box(e.getBoundingClientRect(), e); return v.l > 2 && v.r < innerWidth - 2 && !hits(e, v.l + v.w / 2, v.t + v.h / 2); }).map(name),
    same: [...document.querySelectorAll('ul,ol,tbody,section,div')].filter((box) => box.children.length >= 4).flatMap((box) => { const first = [...box.children].map((row) => [...row.querySelectorAll('svg')].find((v) => { const b = v.closest('button,a'); return __ui.shown(v) && (!b || b.textContent.trim()) && v.getBoundingClientRect().left < row.getBoundingClientRect().left + row.getBoundingClientRect().width / 2; })).filter(Boolean).map((v) => v.innerHTML).filter((m) => !m.includes('<use')); return first.length >= 4 && new Set(first).size === 1 ? [(box.id || box.className || box.tagName) + ` ${first.length} 行`] : []; }),
    mute: taps().filter((e) => !(e.getAttribute('aria-label') || e.title || e.textContent.trim() || e.querySelector('img[alt]:not([alt=""])') || e.labels?.length)).map((e) => e.className || e.tagName),
  }; });
  await page.evaluate(() => { for (const e of document.querySelectorAll('svg')) { e.dataset.keep = e.getAttribute('style') ?? ''; e.style.setProperty('color', getComputedStyle(e).color, 'important'); } }); // 只藏字，图标留着
  const hide = await page.addStyleTag({ content: ':not(svg):not(svg *),*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}svg text,svg tspan{fill:transparent!important;stroke:transparent!important}*,*::before,*::after{transition:none!important;animation-play-state:paused!important}' });
  const shot = (await page.screenshot()).toString('base64'); await hide.evaluate((e) => { e.remove(); for (const s of document.querySelectorAll('svg[data-keep]')) { if (s.dataset.keep) s.setAttribute('style', s.dataset.keep); else s.removeAttribute('style'); delete s.dataset.keep; } }); await page.waitForTimeout(260);
  // 盖住文字，再去掉平涂的底色和按钮，还剩多少：量得出有没有画面。平涂的色块边缘不是直的（水面、山），也算画面
  info.art = await page.evaluate(async (shot) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + shot; await img.decode(); const c = document.createElement('canvas'), w = (c.width = 240), h = (c.height = Math.round((240 * img.height) / img.width)), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, px = [], bin = {}, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); for (let i = 0; i < w * h; i++) { const q = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]], k = q.map((v) => v >> 3).join(); px.push(q); (bin[k] ??= [0, 0, 0, 0])[0]++; q.forEach((v, j) => (bin[k][j + 1] += v)); }
    const flat = []; for (const [n, r, e, b] of Object.values(bin).sort((x, y) => y[0] - x[0])) { const q = [r / n, e / n, b / n]; if (n > w * h * 0.12 && flat.every((f) => far(f, q) > 14)) flat.push(q); }
    const wavy = flat.map((f, n) => { if (!n) return false; const tops = []; for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (far(px[y * w + x], f) <= 22) { tops.push(y); break; } const most = Math.max(...Object.values(tops.reduce((o, y) => ((o[y] = (o[y] || 0) + 1), o), {}))); return tops.length > w * 0.4 && most < tops.length * 0.6; });
    const btn = [...document.querySelectorAll('button,a[href],input,select')].map((e) => e.getBoundingClientRect()).filter((r) => r.width * r.height < innerWidth * innerHeight * 0.12);
    return Math.round((px.filter((q, i) => { const n = flat.findIndex((f) => far(f, q) <= 22); if (n >= 0) return wavy[n]; const x = (((i % w) + 0.5) / w) * innerWidth, y = ((Math.floor(i / w) + 0.5) / h) * innerHeight; return !btn.some((r) => x > r.left && x < r.right && y > r.top && y < r.bottom); }).length / (w * h)) * 1000) / 10;
  }, shot);
  const dim = await page.evaluate(async ({ shot, text }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + shot; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const lin = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b), k = img.width / innerWidth;
    return text.map((x) => { const m = x.color, al = m[3], w = Math.max(1, Math.round(x.v.w * k)), h = Math.max(1, Math.round(x.v.h * k)); if (al < 0.05) return null; const d = g.getImageData(Math.round(x.v.l * k), Math.round(x.v.t * k), w, h).data, all = []; for (let i = 0; i < d.length; i += 4 * Math.max(1, Math.floor((w * h) / 400))) { const bg = [d[i], d[i + 1], d[i + 2]], fg = bg.map((v, n) => v + (m[n] - v) * al), a = lum(...fg), b = lum(...bg); all.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)); } all.sort((p, q) => p - q); const big = x.size >= 24 || (x.size >= 18.6 && x.weight >= 600); return { s: x.s, size: x.size, c: +all[Math.floor(all.length * 0.15)].toFixed(1), need: big ? 3 : 4.5 }; }).filter(Boolean);
  }, { shot, text: info.text });
  const low = dim.filter((d) => d.c < d.need).sort((p, q) => p.c / p.need - q.c / q.need), worst = low.filter((d) => d.c < d.need * 0.8);
  say(worst.length ? '不过' : low.length ? '看看' : '过', `${label} 文字对比度够`, list(low.map((d) => `「${d.s}」${d.c}（要 ${d.need}）`)));
  say(info.cut.length ? '不过' : '过', `${label} 文字没被切掉`, list(info.cut));
  say(info.gone.length ? '不过' : '过', `${label} 没有字被挤没了`, info.gone.length ? `${list(info.gone)}。旁边的太长，把它挤成了零宽；给它留最小宽度，让长的那个折行` : '');
  say(info.small.length ? '不过' : '过', `${label} 点击区都不小于 44`, list(info.small));
  say(info.nick.length ? '不过' : '过', `${label} 横滑的条目没被切边`, list(info.nick));
  say(info.grid.length ? '看看' : '过', `${label} 没有拿图标小卡片拼格子`, list(info.grid));
  say(info.same.length ? '看看' : '过', `${label} 每行的图标有区别`, info.same.length ? `${list(info.same)}都是同一个图标，等于没说。按类别换不同的，或者删掉` : '');
  say(info.covered.length ? '看看' : '过', `${label} 按钮都点得到`, list(info.covered));
  say(info.mute.length ? '不过' : '过', `${label} 图标按钮都写了 aria-label`, list(info.mute));
  return info;
}
const base = await look(page, '首屏');
if (kind === 'list') {   // 天天开着干活的列表：地方要给内容，点开要真的多出东西
  const p = await open(MAIN), r = await p.evaluate(async () => {
    const { texts, shown, box } = __ui, all = () => texts().filter((x) => x.seen), full = innerWidth * innerHeight, rows = [...document.querySelectorAll('li,tr,[role=listitem],[role=row],.row')].filter((e) => shown(e) && e.getBoundingClientRect().width > 200 && e.textContent.trim().length > 3 && !e.querySelector('li,tr')), pic = Math.max(0, ...[...document.querySelectorAll('svg,canvas')].filter(shown).map((e) => { const v = box(e.getBoundingClientRect(), e); return (v.w * v.h * 100) / full; }));
    if (rows.length < 3) return { pic }; const said = all().map((x) => x.s), known = new Set(said), chars = said.join(' '), row = rows[1], hit = row.matches('button,a') ? row : row.querySelector('button,a,[onclick]') ?? row; hit.click(); await new Promise((ok) => setTimeout(ok, 900));
    const added = all().filter((x) => !known.has(x.s)).sort((a, b) => b.size - a.size); if (!added.length) return { pic };
    let b = added[0].el; while (b.parentElement && b.parentElement !== document.body && !rows.some((e) => b.parentElement.contains(e))) b = b.parentElement;
    const text = added.map((x) => x.s).join(' '), fresh = new Set((text.match(/[A-Za-z\u3400-\u9fff]/g) || []).filter((c) => !chars.includes(c))).size + 2 * (text.match(/\d[\d ]{4,}/g) || []).filter((n) => !chars.includes(n)).length, v = box(b.getBoundingClientRect(), b);
    return { pic, area: Math.round((v.w * v.h * 100) / full), fresh, media: [...b.querySelectorAll('img,video')].some(shown), say: added.slice(0, 2).map((x) => x.s.slice(0, 14)).join('、') };
  });
  say(r.pic > 10 ? '不过' : '过', '没有拿大图标、装饰画占地方', r.pic > 10 ? `一个图形占了 ${Math.round(r.pic)}%。后台列表的地方留给内容` : '');
  if (r.area) say(r.area >= 20 && r.fresh <= 4 && !r.media ? '不过' : '过', '点开一行，真的多出东西', r.area >= 20 && r.fresh <= 4 && !r.media ? `占了 ${r.area}% 的地方，写的是「${r.say}」，列表里都有了。在那一行上直接做完，或者放列表里没有的：经过、照片、电话` : `占 ${r.area}%`);
  await p.close();
} else if (kind !== 'read') say(base.art < 1.2 && kind !== 'form' ? '不过' : base.art < 3 ? '看看' : '过', '首屏有画面', `盖住文字，去掉平涂的底色和按钮，还剩 ${base.art}%${base.art < 3 ? '。只剩一张空底：画面没写，或者写了没显示出来。看截图，再从 art.md 挑一种画法，想不出就用 K 招牌' : ''}`);
const tiny = base.text.filter((t) => t.size < 11).map((t) => `「${t.s}」${t.size}px`);
say(tiny.length > 1 ? '看看' : '过', '字都不小于 11px', list(tiny));
const para = await page.evaluate(() => [...document.querySelectorAll('p,li,dd,blockquote,figcaption')].filter((e) => __ui.shown(e) && e.textContent.trim().length > 40 && ![...e.children].some((c) => /^(P|LI|DIV|UL|OL|SECTION)$/.test(c.tagName))).map((e) => { const s = getComputedStyle(e), f = parseFloat(s.fontSize), w = e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), cn = /[\u3400-\u9fff]/.test(e.textContent); return { t: e.textContent.trim().slice(0, 10), n: Math.round(w / (cn ? f : f * 0.5)), lim: cn ? 42 : 84, lh: parseFloat(s.lineHeight) / f }; }));
say(para.some((x) => x.n > x.lim) ? '看看' : '过', '一行不太长（中文 ≤42 字）', list(para.filter((x) => x.n > x.lim).map((x) => `「${x.t}…」${x.n} 字`)));
say(para.some((x) => x.lh < 1.4) ? '看看' : '过', '成段的字行高不小于 1.4', list(para.filter((x) => x.lh < 1.4).map((x) => `「${x.t}…」${x.lh.toFixed(2)}`)));
const shots = [MAIN.join('x')];
for (const [i, st] of states.entries()) { const p = await open(MAIN, st); await look(p, `状态 ${st}`); await p.screenshot({ path: `${OUT}/状态${i + 1}.png` }); shots.push(`状态${i + 1}`); await p.context().close(); }

console.log('\n四、各种屏幕都摆得下');
for (const size of [[320, 568], [393, 852], [430, 932], [844, 390], [820, 1180], [1280, 800]].filter((x) => x.join() !== MAIN.join())) {
  const p = await open(size, '', { wait: 700 }), tag = size.join('x');
  const r = await p.evaluate((W) => { const { texts, taps, name } = __ui, inRow = (e) => { for (; e && e !== document.body; e = e.parentElement) if (/(auto|scroll)/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 4) return true; return false; }; return { over: document.scrollingElement.scrollWidth - W, out: texts().filter((x) => x.r.left < W - 6 && x.r.right > W + 3 && x.v.h > 4 && !inRow(x.el)).map((x) => x.s.slice(0, 14)), clash: (() => { const b = taps().filter((e) => !inRow(e)).map((e) => [e, e.getBoundingClientRect()]), hit = []; for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) { const [e, p] = b[i], [f, q] = b[j]; if (e.contains(f) || f.contains(e)) continue; const A = p.width * p.height, B = q.width * q.height, [g, u] = A < B ? [e, p] : [f, q], back = A < B ? q : p; if (Math.max(A, B) > innerWidth * innerHeight * 0.25 && Math.min(A, B) < Math.max(A, B) * 0.25 && u.left > back.left - 2 && u.right < back.right + 2 && __ui.hits(g, u.left + u.width / 2, u.top + u.height / 2)) continue; /* 整屏能拖的底面上放按钮，正常 */ const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (w > 14 && h > 14 && w * h > 0.3 * Math.min(p.width * p.height, q.width * q.height)) hit.push(name(e) + ' 压着 ' + name(f)); } return hit; })() }; }, size[0]);
  say(r.over > 1 || r.out.length ? '不过' : r.clash.length ? '看看' : '过', tag, [r.over > 1 ? `横向多出 ${r.over}px` : '', r.out.length ? '文字出界 ' + list(r.out, 3) : '', r.clash.length ? list(r.clash, 3) : ''].filter(Boolean).join('；'));
  await p.screenshot({ path: `${OUT}/${tag}.png` }); shots.push(tag); await p.context().close();
}

console.log('\n五、动得对');
const motion = await page.evaluate(() => {
  const out = { all: [], slow: [], layout: [], reduce: false, moves: 0, css: '', curves: 0, blur: 0, violet: 0 }, sec = (s) => (s.endsWith('ms') ? parseFloat(s) / 1000 : parseFloat(s)) || 0;
  const walk = (rules) => { for (const r of rules) { if (r.cssRules && r.type !== 1) { if (/prefers-reduced-motion/.test(r.conditionText ?? r.media?.mediaText ?? '')) out.reduce = true; walk(r.cssRules); if (r.type === 7) { const p = [...r.cssRules].flatMap((f) => [...f.style]); const l = p.filter((x) => /^(width|height|top|left|right|bottom|margin|padding)/.test(x)); if (l.length) out.layout.push(`@keyframes ${r.name} ${l[0]}`); } continue; } if (!r.style) continue; out.css += r.cssText + '\n'; const s = r.style, tp = s.transitionProperty.split(',').map((x) => x.trim()).filter(Boolean), td = s.transitionDuration.split(',').map((x) => sec(x.trim())); if (Math.max(0, ...td) > 0) { out.moves++; if (tp.includes('all')) out.all.push(r.selectorText); const l = tp.filter((x) => /^(width|height|top|left|right|bottom|margin|padding|max-height)/.test(x)); if (l.length) out.layout.push(`${r.selectorText} ${l[0]}`); if (Math.max(...td) > 0.6) out.slow.push(`${r.selectorText} ${Math.max(...td)}s`); } const ad = Math.max(0, ...s.animationDuration.split(',').map((x) => sec(x.trim()))); if (ad > 0) { out.moves++; if (ad > 1.6 && !/infinite/.test(s.animationIterationCount)) out.slow.push(`${r.selectorText} ${ad}s`); } if (/cubic-bezier|var\(--ease/.test(r.cssText)) out.curves++; if (s.backdropFilter && s.backdropFilter !== 'none') out.blur++; } };
  for (const sh of document.styleSheets) if (!/vendor|node_modules|cdn|unpkg|jsdelivr/.test(sh.href ?? '')) try { walk(sh.cssRules); } catch { /* 跨域样式读不到 */ }
  return out;
});
say(motion.all.length ? '不过' : '过', '没有 transition: all', list(motion.all));
say(motion.layout.length ? '不过' : '过', '动画只动 transform、opacity、颜色，不改宽高位置', list(motion.layout));
say(motion.slow.length ? '看看' : '过', '过渡都不超过 0.6 秒', list(motion.slow));
say(motion.moves && !motion.reduce ? '不过' : '过', '处理了「减少动态效果」');
say(/:active/.test(motion.css) ? '过' : '看看', '按下有反馈（:active）');
say(/outline:\s*(none|0)/.test(motion.css) && !/:focus-visible/.test(motion.css) ? '不过' : '过', '没有去掉键盘焦点框');
say(motion.moves > 2 && !motion.curves ? '看看' : '过', '有自己的缓动曲线（cubic-bezier）');
const rows = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => /x|both|inline/.test(getComputedStyle(e).scrollSnapType) && e.scrollWidth > e.clientWidth + 40 && __ui.shown(e) && e.getBoundingClientRect().top < innerHeight - 40).map((e, i) => { e.dataset.uiRow = i; return i; }));
if (!rows.length) say('过', '没有横滑的卡片，不用查吸附');
for (const i of rows) {
  const cdp = await page.context().newCDPSession(page), t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), res = [];
  await page.evaluate(() => { window.__shift = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__shift += e.value; }).observe({ type: 'layout-shift' }); });
  for (const f of [0.3, 0.55, 0.8, -0.4]) {
    const b = await page.evaluate((i) => { const e = document.querySelector(`[data-ui-row="${i}"]`), r = __ui.box(e.getBoundingClientRect(), e); return { x: r.l + r.w / 2, y: r.t + Math.min(40, r.h / 2), w: e.children[0].getBoundingClientRect().width }; }, i), d = -f * Math.min(b.w, 330) - Math.sign(f) * 14;
    await t('touchStart', b.x - d / 2, b.y); for (let k = 1; k <= 10; k++) { await t('touchMove', b.x - d / 2 + (d * k) / 10, b.y); await page.waitForTimeout(16); } await page.waitForTimeout(90); await t('touchEnd'); await page.waitForTimeout(1200);
    res.push(await page.evaluate((i) => { const e = document.querySelector(`[data-ui-row="${i}"]`), s = getComputedStyle(e), q = e.getBoundingClientRect(), pad = parseFloat(s.scrollPaddingLeft) || 0; if (e.scrollLeft >= e.scrollWidth - e.clientWidth - 2 || e.scrollLeft <= 2) return 0; return Math.min(...[...e.children].map((c) => { const r = c.getBoundingClientRect(), a = getComputedStyle(c).scrollSnapAlign; return a.includes('center') ? Math.abs((r.left + r.right) / 2 - (q.left + q.right) / 2) : Math.abs(r.left - q.left - pad); })); }, i));
  }
  say(res.some((x) => x > 2.5) ? '不过' : '过', '滑动后停在整张', res.map((x) => `差 ${x.toFixed(1)}px`).join(' '));
  const shift = await page.evaluate(() => window.__shift); say(shift > 0.02 ? '看看' : '过', '滑动途中布局没有变（iPhone 上会让卡片停在半路）', shift > 0.02 ? `偏移 ${shift.toFixed(3)}` : '');
}

console.log('\n六、手机细节和常见的「AI 味」');
const meta = await page.evaluate(() => ({ vp: document.querySelector('meta[name=viewport]')?.content ?? '', theme: !!document.querySelector('meta[name=theme-color]'), mask: [...document.querySelectorAll('body *')].some((e) => { const c = getComputedStyle(e), m = c.maskImage || c.webkitMaskImage || ''; return /url\(/.test(m) && /gradient\(/.test(m); }), lang: document.documentElement.lang, alt: [...document.images].filter((i) => !i.hasAttribute('alt')).length, sizes: [...new Set(__ui.texts().map((x) => x.size))].sort((a, b) => a - b), weights: [...new Set(__ui.texts().map((x) => x.weight))], radius: [...new Set([...document.querySelectorAll('body *')].filter(__ui.shown).map((e) => getComputedStyle(e).borderTopLeftRadius).filter((r) => r !== '0px' && !/%|99/.test(r)))], black: [...document.querySelectorAll('body, body *')].filter((e) => { const r = e.getBoundingClientRect(); const c = __ui.rgba(getComputedStyle(e).backgroundColor); return c[3] > 0.9 && c[0] + c[1] + c[2] < 4 && r.width * r.height > 4e4; }).length }));
say(/viewport-fit=cover/.test(meta.vp) ? '过' : '看看', 'viewport-fit=cover');
say(/safe-area-inset/.test(motion.css) ? '过' : '看看', '让开刘海和底部横条（env(safe-area-inset-*)）');
say(/\b100vh\b/.test(motion.css) && !/dvh|svh/.test(motion.css) ? '不过' : '过', '用了 dvh，不是只写 100vh');
say(meta.mask ? '不过' : '过', '遮罩里没有把图片和渐变叠在一起', meta.mask ? 'iPhone 第一次打开会漏画一层，改用 clip-path' : '');
say(meta.theme ? '过' : '看看', 'theme-color');
say(meta.alt ? '不过' : '过', '图片都写了 alt', meta.alt ? `${meta.alt} 张` : '');
const hue3 = await page.evaluate(() => { const s = getComputedStyle(document.documentElement); return ['--hue', '--hue-a', '--hue-b'].map((k) => s.getPropertyValue(k).trim()); });
if (hue3[0]) say(hue3.join() === '250,250,55' ? '不过' : '过', '三个色相按方向卡改过了', hue3.join() === '250,250,55' ? '还是 base.css 的默认蓝。从主角身上取颜色，改 --hue --hue-a --hue-b（真要蓝，也换成 245 或 255，说明是自己选的）' : `--hue ${hue3[0]}，--hue-a ${hue3[1]}，--hue-b ${hue3[2]}`);
const misuse = []; for (const m of motion.css.matchAll(/var\(--hue(-[ab])?\)/g)) { let d = 0, i = m.index - 1; for (; i >= 0 && !/[;{}]/.test(motion.css[i]); i--) { if (motion.css[i] === ')') d++; else if (motion.css[i] === '(' && d-- === 0) break; } const fn = motion.css[i] === '(' ? motion.css.slice(0, i).match(/[\w-]+$/)?.[0] : '', from = Math.max(motion.css.lastIndexOf(';', m.index), motion.css.lastIndexOf('{', m.index)) + 1, line = motion.css.slice(from, m.index + m[0].length).trim(); if (!/^(oklch|lch|hsla?|calc|hue-rotate|min|max|clamp)$/.test(fn) && !line.startsWith('--')) misuse.push(line.slice(0, 60)); }
say(misuse.length ? '不过' : '过', '没有把色相数字当颜色用', misuse.length ? `${list(misuse, 3)}。--hue 是数字，写进颜色整条就失效；用 --fill、--accent，或 oklch(60% .15 var(--hue-a))` : '');
judge(meta.sizes.length, 9, 13, '字号种类', `${meta.sizes.length} 种（≤9 合格）：${meta.sizes.join(' ')}`);
judge(meta.weights.length, 3, 4, '字重种类', `${meta.weights.length} 种：${meta.weights.join(' ')}`);
judge(meta.radius.length, 6, 8, '圆角种类', `${meta.radius.length} 种：${meta.radius.join(' ')}`);
const hue = (r, g, b) => { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; if (!d || d / M < 0.35) return -1; const h = M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
const violet = (motion.css.match(/gradient\([^;{}]*\)/g) || []).filter((g) => { const c = [...g.matchAll(/rgba?\((\d+), (\d+), (\d+)/g)].map((m) => hue(+m[1], +m[2], +m[3])).concat([...g.matchAll(/oklch\([\d.%]+ ([\d.]+) ([\d.]+)/g)].map((m) => (+m[1] > 0.06 && +m[2] > 275 && +m[2] < 325 ? 270 : -1))).filter((h) => h >= 0); return c.length > 1 && c.filter((h) => h > 238 && h < 312).length >= c.length / 2; }).length;
say(violet ? '看看' : '过', '没有紫色渐变', violet ? `${violet} 处` : '');
const rings = await page.evaluate(() => { const c = {}; for (const e of document.querySelectorAll('circle,ellipse,body *')) { const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (r.width < 60 || Math.abs(r.width - r.height) > 2 || !__ui.shown(e)) continue; if (/^(circle|ellipse)$/i.test(e.tagName) || (parseFloat(s.borderTopLeftRadius) >= r.width * 0.45 || s.borderTopLeftRadius === '50%') && !e.matches('button,a')) { const k = `${Math.round((r.left + r.width / 2) / 6)},${Math.round((r.top + r.height / 2) / 6)}`; (c[k] ??= new Set()).add(Math.round(r.width / 4)); } } return Math.max(0, ...Object.values(c).map((v) => v.size)); }), ripple = /repeating-radial-gradient/.test(motion.css);
say(rings >= 4 || ripple ? '看看' : '过', '没有同心圆装饰', rings >= 4 || ripple ? `${ripple ? 'repeating-radial-gradient' : `一圈套一圈，${rings} 个`}。放哪个产品都行，等于没画；换成这件事自己的画面` : '');
say(motion.blur > 2 ? '看看' : '过', '毛玻璃不超过两处', motion.blur > 2 ? `${motion.blur} 处` : '');
say(meta.black ? '看看' : '过', '没有大面积纯黑 #000');
say(problems.size ? '不过' : '过', '没有报错，没有丢失的文件', list([...problems]));

const sheet = await (await browser.newContext({ viewport: { width: 1800, height: 1000 } })).newPage();
await sheet.setContent(`<body style="margin:0;padding:24px;background:#777;display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start;font:14px sans-serif;color:#fff">${shots.map((s) => `<div>${s}<br><img style="height:${/^(844|1280)/.test(s) || (/^状态/.test(s) && MAIN[0] > 860) ? 380 : 620}px;margin-top:6px" src="data:image/png;base64,${readFileSync(`${OUT}/${s}.png`).toString('base64')}"></div>`).join('')}`);
await sheet.waitForTimeout(300); await sheet.screenshot({ path: `${OUT}/总图.png`, fullPage: true });
await browser.close();
console.log(`\n机器只能查到这里。打开 ${OUT}/总图.png，逐条回答，有「否」就回去改；看不了图就交给人看：
 1 眯眼还能一眼看出主角？  2 三秒内说得出是什么、现在怎样、下一步做什么？  3 画面占首屏一半以上、顶到边（列表、后台不用画面，看地方是不是都给了内容）？
 4 盖住文字还能猜到七成？  5 强调色只在该强调的地方？  6 组内贴近、组间分开，大数字挨着它的说明？  7 左边线不超过两条、数字对齐、字没有挤和切？
 8 每句话、每个数都能在给的材料里找到，没有编的？  9 照片裁到主体、图标粗细配字？  10 320 和 1280 宽都像专门做的？  11 深色分得清层次？  12 随便删一样、把最大那块缩一半会变差？点开多出了新东西？

${bad ? `有 ${bad} 条必须改` : '必须改的：没有'}，${soft} 条看看。截图：${OUT}/总图.png`);
process.exit(bad ? 1 : 0);
