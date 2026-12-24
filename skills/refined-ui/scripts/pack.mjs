#!/usr/bin/env node
// 把草稿合成一个不依赖别的文件的 HTML。用法：node pack.mjs 草稿.html 成品.html
// 草稿里照常写，只有三样东西用记号代替：
//   <style>/*BASE*/ :root{--hue:75;--hue-a:50;--hue-b:220} …自己的样式…</style>       换成整份 base.css，数字字体也放进去
//   <svg data-icon="浇水"></svg>                                           换成图标，中文意思或英文名都行；写在脚本的字符串里也行
//   const icon = /*ICONS 浇水 时间 share*/{};                              名字是变量时用：icon['浇水'] 就是一段 <svg>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { find } from './icon.mjs';
const [from, to] = process.argv.slice(2), asset = (f) => new URL('../assets/' + f, import.meta.url);
if (!from || !to || from === '--help') { console.log('用法：node pack.mjs 草稿.html 成品.html\n草稿的 <style> 第一行写 /*BASE*/，后面写 :root{--hue:75;--hue-a:50;--hue-b:220}；图标写 <svg data-icon="浇水"></svg>；\n图标名是变量时写 const icon = /*ICONS 浇水 时间*/{}; 再用 icon[名字]。'); process.exit(from === '--help' ? 0 : 2); }
if (resolve(from) === resolve(to)) { console.error('草稿和成品不能是同一个文件：以后改的是草稿。'); process.exit(2); }
let html = readFileSync(from, 'utf8'); const missing = new Set(), used = new Set();
const svg = (q, extra = '') => { const all = find(q), hit = all[0]; if (!all.sure) { missing.add(all.length ? `${q}（像的有 ${all.slice(0, 4).map((x) => `${x[0]}：${x[1][0].split(' ')[0]}`).join('，')}）` : q); return ''; } used.add(`${q} → ${hit[0]}（${hit[1][0].split(' ')[0]}）`); return `<svg${extra} viewBox="0 0 24 24" aria-hidden="true">${hit[1][1]}</svg>`; };
const base = () => readFileSync(asset('base.css'), 'utf8').replace('url(numerals.woff2)', `url(data:font/woff2;base64,${readFileSync(asset('numerals.woff2')).toString('base64')})`);
const hasBase = html.includes('/*BASE*/');
if (hasBase) html = html.replace('/*BASE*/', base);
html = html.replace(/\/\*ICONS ([^*]+)\*\/\s*\{\}/g, (_, names) => JSON.stringify(Object.fromEntries(names.trim().split(/\s+/).map((n) => [n, svg(n)]))).replaceAll('</', '<\\/'));
// 写在脚本字符串里的引号可能带反斜杠或是单引号，换进去的也跟着用同一种
html = html.replace(/<svg([^<>]*?)\sdata-icon=(\\?["'])([^"'\\<>${}]+)\2([^<>]*?)(?:\/>|>\s*<\\?\/svg>)/g, (_, a, q, name, b) => { const s = svg(name, (a + b).trimEnd()); return q === '"' ? s : s.replace(/(<svg[^>]*?)( viewBox[\s\S]*)$/, (_, head, rest) => head + rest.replaceAll('"', q)); });
const loose = [...html.matchAll(/data-icon=\\?["'`]?[^\s>]*\$\{[^}]*\}/g)].map((m) => m[0]);
if (missing.size) { console.error(`没有这些图标：${[...missing].join('、')}。写准确的名字，或用 node icon.mjs --list 看全部。`); process.exit(1); }
mkdirSync(dirname(resolve(to)), { recursive: true }); writeFileSync(to, html);
const css = html.match(/<style[^>]*>[\s\S]*?<\/style>/g)?.join('') ?? '', hue = ['--hue', '--hue-a', '--hue-b'].map((k) => [...css.matchAll(new RegExp(`${k}:\\s*([\\d.]+)`, 'g'))].at(-1)?.[1]);
console.log(`好了：${to}，${Math.round(Buffer.byteLength(html) / 1024)} KB。色相 ${hue.join(' / ')}${hue.join() === '250,250,55' ? '（还是默认蓝，按方向卡改）' : ''}。图标 ${used.size} 个${used.size ? '：' + [...used].join('，') : ''}。`);
if (!hasBase) console.log('注意：草稿里没有 /*BASE*/，base.css 没有放进去。');
if (loose.length) console.log(`注意：这几处图标名是变量，换不了，改用 /*ICONS …*/{}：${loose.slice(0, 3).join(' ')}`);
