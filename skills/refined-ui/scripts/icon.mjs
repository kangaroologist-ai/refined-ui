#!/usr/bin/env node
// 取图标。用法：node icon.mjs 浇水 时间 share      按中文意思或英文名找，打印可以直接粘贴的 <svg>
//              node icon.mjs --list               列出全部名字
// 图标：Tabler Icons，MIT，Copyright (c) 2020-2026 Paweł Kuna，https://tabler.io/icons 。同一个界面只用这一套。
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const all = Object.entries(JSON.parse(readFileSync(new URL('../assets/icons.json', import.meta.url))));
/** 别的图标库里的叫法，认得就直接换成这一套的 */
const ALIAS = Object.fromEntries('tool:wrench tools repair spanner|droplet:water drop leak|bolt:zap lightning electric electricity power|bulb:light lightbulb|flame:fire|temperature:thermometer heat heating|trash:delete remove bin|pencil:edit pen|x:close cancel|arrow-left:back|dots:more more-horizontal ellipsis|map-pin:location pin marker place|clock:time watch|calendar:date|user:person profile|users:people group|alert-triangle:warning alert|info-circle:info|coin:money dollar|shopping-cart:cart|mail:email|settings:gear cog|player-play:play|player-pause:pause|arrow-back-up:undo|check:done ok tick complete|tools-kitchen-2:food restaurant|photo:image picture|home:house|volume:sound|heart:favorite like|message:chat message-circle|key:access|door:gate|elevator:lift'.split('|').flatMap((l) => { const [to, from] = l.split(':'); return from.split(' ').map((f) => [f, to]); }));
/** 从最像的排起，返回 [[英文名, [中文关键词, 图形]], …]。sure 是「就是它」的个数，后面的只是像 */
export function find(q) {
  const key = q.toLowerCase().trim(), to = ALIAS[key] ?? key, rank = ([k, [t]]) => { const w = t.split(' '); return k === to || w.includes(q) ? 4 : w.some((x) => q.includes(x) && x.length > 1) ? 3 : w.some((x) => x.includes(q) || q.includes(x)) ? 2 : k.split('-').includes(to) || k.includes(to) ? 1 : 0; };
  const hit = all.filter((e) => rank(e)).sort((a, b) => rank(b) - rank(a)); hit.sure = hit.filter((e) => rank(e) >= 2).length; return hit;
}
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  if (!args.length || args[0] === '--help') { console.log('用法：node icon.mjs 浇水 时间 share   或   node icon.mjs --list'); process.exit(args.length ? 0 : 1); }
  if (args[0] === '--list') { console.log(all.map(([k, [t]]) => `${k}（${t}）`).join('  ')); process.exit(0); }
  for (const q of args) {
    const hit = find(q);
    if (!hit.length) { console.log(`<!-- ${q}：没有。换个说法再找，或到 https://tabler.io/icons 拿同一套的 -->`); continue; }
    const [name, [means, body]] = hit[0], other = hit.slice(1, 5).map((x) => `${x[0]}（${x[1][0]}）`).join('、');
    console.log(`<!-- ${q} → ${name}（${means}）${hit.sure ? '' : '，只是名字像，看清楚是不是它'}${other ? `。还有 ${other}` : ''} -->\n<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`);
  }
}
