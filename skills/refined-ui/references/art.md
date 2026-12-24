# 美术：画面怎么撑起来

目录：构图六条 · 没有照片怎么办 · 十一种画法（可以直接抄）· 质感细节 · 常见失手

## 构图六条

1. **顶到边。** 主角铺满或贴着屏幕边，不套卡片。套进带圆角的框里，它就成了一张插图。
2. **大小反差要狠。** 最大的字和正文至少差四倍：手机 64–120px，桌面 96–200px，字重 500，不用极细的。中间尺寸少用。
3. **敢切。** 大东西被屏幕边切掉一点，显得更大。切掉不超过三成，还认得出。
4. **空白放在一处。** 留一大块给主角呼吸，不要每块之间平均分。
5. **别都居中。** 主角偏向一边或沉在下面，字放在对角。
6. **压住一点。** 浮着的小东西压在主角上面，画面才有前后。

## 没有照片怎么办

让内容自己变成画面。**一页只用一种画法，做到半屏以上**；撒几个小图案不算画面。

| 内容里有 | 用 |
|---|---|
| 时间、天气、户外、清晨夜晚 | A 天光，再加 B 剪影 |
| 余量、进度、水电、睡了多久 | C 水位 |
| 走势 | D 一条线 |
| 每天、每月、每个时段的多少（看板最常用） | I 大柱子 |
| 谁最多、谁占多少 | J 色带排行 |
| 手机上一次只看一件，想不出别的画面 | K 招牌 |
| 一个关键的数或词 | E 大字当画 |
| 预订、凭证、菜单 | F 票据 |
| 声音 | G 波形 |
| 名额、次数、库存 | H 数量成形 |

画得出的才画：几何、线、水面、山、草、远处的鸟。人、手、近处的动物、具体的机器画不像，不要画。同心圆、斑点、光晕、抽象波浪、网格线当背景，哪个产品都能用，等于没有。

## 十一种画法

代码能直接用，颜色都来自 `base.css`。放进一个 `position: relative; overflow: hidden` 的容器里。自己另写画面用的 svg，也要加 `class="art"`，不然会带上图标的描边。

### A 天光：几点就是几点的颜色

```js
const SKY = [[0, '#0b1020', '#161f38'], [5, '#141d3c', '#3a4674'], [6.4, '#5d7fb4', '#f1b98c'], [8, '#8db9e2', '#e3edf3'], [12, '#7db0e0', '#d8e8f3'], [16, '#8db4da', '#efe3cc'], [17.5, '#7391c4', '#f3bb82'], [18.6, '#2f437f', '#d98468'], [19.6, '#17234a', '#3d4a80'], [21, '#0d1428', '#1b2644'], [24, '#0b1020', '#161f38']];
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), blend = (a, b, t) => `rgb(${hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t))})`;
const sky = (t) => { const i = Math.max(1, SKY.findIndex((s) => s[0] >= t)), a = SKY[i - 1], b = SKY[i], k = (t - a[0]) / (b[0] - a[0]); return [blend(a[1], b[1], k), blend(a[2], b[2], k)]; };   // t 是几点，6.5 就是六点半；返回上、下两个颜色
const sun = (x, y) => `radial-gradient(circle at ${x}% ${y}%, rgba(255,240,214,.95) 0 20px, rgba(255,220,170,.35) 21px 60px, transparent 130px)`;
// box.style.background = `${sun(68, 58)}, linear-gradient(${sky(6.7).join(',')})`
```

天色亮的时候字用深色，17.5 点以后和 6 点以前用白字。

### B 剪影：越远越接近天色，越近越深

```js
/** 山、水、芦苇、远处的鸟。w h 是画布比例，t 是几点；seed 换一个数就是另一片。返回一段 svg，铺满容器底部 */
function land(w, h, t, { hills = 3, reeds = 26, birds = 5, seed = 7 } = {}) {
  let s = seed, out = ''; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), [top, low] = sky(t), mix = (k) => `color-mix(in oklab, ${low}, #0d1a22 ${k}%)`, lake = `lake${seed}-${Math.round(t * 10)}`;
  for (let i = 0; i < hills; i++) { const y0 = h * (.6 + i * .085), amp = 26 - i * 5, ph = rnd() * 9; let d = `M0 ${h}V${y0}`; for (let x = 0; x <= w + 12; x += 12) d += `L${x} ${(y0 + Math.sin(x / 71 + ph) * amp * .6 + Math.sin(x / 29 + ph * 2) * amp * .22).toFixed(1)}`; out += `<path d="${d}V${h}Z" fill="${mix(14 + i * 16)}"/>`; }
  out += `<defs><linearGradient id="${lake}" x2="0" y2="1"><stop stop-color="${low}"/><stop offset="1" stop-color="${top}"/></linearGradient></defs><rect y="${h * .83}" width="${w}" height="${h * .17}" fill="url(#${lake})"/>`;
  for (let i = 0; i < reeds; i++) { const x = rnd() * w, tall = h * (.1 + rnd() * .2), b = (rnd() - .3) * 26, y = h * (.92 + rnd() * .14); out += `<path d="M${x} ${y}q${b * .2} ${-tall * .6} ${b} ${-tall}" fill="none" stroke="${mix(80)}" stroke-width="${1.2 + rnd()}"/><ellipse cx="${x + b}" cy="${y - tall}" rx="2.2" ry="9" fill="${mix(80)}" transform="rotate(${b * .8} ${x + b} ${y - tall})"/>`; }
  for (let i = 0; i < birds; i++) { const x = w * .5 + i * 24 - (i % 2) * 6, y = h * .34 + Math.abs(i - 2) * 11, z = 8 + (i % 3) * 2; out += `<path d="M${x - z} ${y - z * .35}q${z * .55} ${-z * .28} ${z} ${z * .4}q${z * .45} ${-z * .68} ${z} ${-z * .4}" fill="none" stroke="${mix(72)}" stroke-width="1.8" stroke-linecap="round"/>`; }
  return `<svg class="art" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%">${out}</svg>`;
}
// box.innerHTML = land(393, 640, 6.7)
```

不要水边就把 `reeds` 设成 0；城市把山换成一排高矮不一的矩形，同样越远越淡。

### C 水位：还剩多少，一眼看出

```css
.water { position: absolute; inset: 0; overflow: hidden; }                    /* 用 --level 控制，0 到 1 */
.water i { position: absolute; inset: 0 -120px -20px 0; transform: translateY(calc((1 - var(--level)) * 100%)); background: var(--fill); transition: transform .9s var(--ease); clip-path: var(--wave); }
.water i:first-child { opacity: .35; margin-left: -46px; translate: 0 -9px; }  /* 后面那层浪淡一点、错开 */
```

```html
<div class="water" style="--level:.46"><i></i><i></i></div>
```

```js
/** 波浪边：每 8px 一个点，w 比容器宽一些 */
const wave = (w, amp = 6, len = 120) => `polygon(${Array.from({ length: Math.ceil(w / 8) + 1 }, (_, i) => `${i * 8}px ${(amp + 1 - amp * Math.sin((i * 16 * Math.PI) / len)).toFixed(1)}px`).join()}, ${Math.ceil(w / 8) * 8}px 100%, 0 100%)`;
document.documentElement.style.setProperty('--wave', wave(innerWidth + 160));
```

改 `--level`，水自己涨上去。压在水里的字用白色。

### D 一条线：走势

```js
const smooth = (pts) => pts.map(([x, y], i, a) => { if (!i) return `M${x} ${y}`; const p0 = a[i - 2] ?? a[i - 1], p1 = a[i - 1], p3 = a[i + 1] ?? a[i], k = .18; return `C${p1[0] + (x - p0[0]) * k} ${p1[1] + (y - p0[1]) * k} ${x - (p3[0] - p1[0]) * k} ${y - (p3[1] - p1[1]) * k} ${x} ${y}`; }).join('');
function trend(v, w, h) {
  const lo = Math.min(...v), hi = Math.max(...v), pts = v.map((n, i) => [(i * (w - 16)) / (v.length - 1), 12 + (1 - (n - lo) / (hi - lo || 1)) * (h - 60)]), d = smooth(pts), [x, y] = pts.at(-1);
  return `<svg class="art" viewBox="0 0 ${w} ${h}" aria-hidden="true" style="position:absolute;left:0;bottom:0;overflow:visible"><defs><linearGradient id="under" x2="0" y2="1"><stop stop-color="var(--fill)" stop-opacity=".32"/><stop offset=".55" stop-color="var(--fill)" stop-opacity=".1"/><stop offset="1" stop-color="var(--fill)" stop-opacity="0"/></linearGradient></defs><path d="${d}V${h}H0Z" fill="url(#under)"/><path d="${d}" fill="none" stroke="var(--fill)" stroke-width="3"/><circle cx="${x}" cy="${y}" r="6" fill="var(--card)" stroke="var(--fill)" stroke-width="3"/></svg>`;
}
// box.innerHTML += trend([62, 58, 71, 66, 60, 54, 57, 49, 52, 44, 47, 41], 393, 340)
```

最后那个点就是现在，旁边直接写数。左右顶到屏幕边，不画坐标轴。

### E 大字当画

```css
.giant { position: absolute; left: -.04em; bottom: -.14em; font: 500 min(62vw, 330px)/.8 var(--num); letter-spacing: -.04em; color: var(--accent); white-space: nowrap; }
```

只写一个数或两三个字，沉到底边，切掉一点。上面角落放一句小字说明它是什么。

### F 票据：凭证、预订

```css
.paper { filter: drop-shadow(0 1px 2px rgb(0 0 0 / .1)) drop-shadow(0 14px 30px rgb(0 0 0 / .14)); }   /* 影子写在外层，缺口才有影子 */
.ticket { --cut: 236px; border-radius: 14px; background: var(--card); -webkit-mask: radial-gradient(circle 9px at 0 var(--cut), transparent 98%, #000) 0 0 / 51% 100% no-repeat, radial-gradient(circle 9px at 100% var(--cut), transparent 98%, #000) 100% 0 / 51% 100% no-repeat; mask: radial-gradient(circle 9px at 0 var(--cut), transparent 98%, #000) 0 0 / 51% 100% no-repeat, radial-gradient(circle 9px at 100% var(--cut), transparent 98%, #000) 100% 0 / 51% 100% no-repeat; }
```

`--cut` 是两边半圆缺口离顶多远，同一高度画一条虚线。

### G 波形：声音

```js
const bars = (n, played, seed = 5) => { let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); return Array.from({ length: n }, (_, i) => `<i style="flex:1;border-radius:9px;height:${Math.round(Math.max(.06, (Math.abs(Math.sin(i / 7.5)) * .7 + .15) * (.5 + rnd() * .7)) * 100)}%;background:${i < played ? 'var(--fill)' : 'color-mix(in oklab, var(--ink) 26%, transparent)'}"></i>`).join(''); };
// <div style="display:flex;align-items:center;gap:2.5px;height:240px"> 里放 bars(58, 25)。有真的音频数据就用真的
```

### H 数量成形：每一个都看得见

```js
const pieces = (all, used) => Array.from({ length: all }, (_, i) => `<i style="border-radius:${['46% 54% 58% 42%/52% 44% 56% 48%', '54% 46% 44% 56%/46% 56% 44% 54%', '50% 50% 60% 40%/56% 48% 52% 44%'][i % 3]};${i < used ? 'background:var(--fill)' : 'box-shadow:inset 0 0 0 2px var(--fill-2)'}"></i>`).join('');
// <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;height:400px"> 里放 pieces(12, 8)
```

形状换成跟内容有关的：鸟蛋、杯子的圆口、座位的方块。二十个以内才数得清，再多用 C。

### I 大柱子：从底边长上来

```css
.cols { display: flex; align-items: stretch; gap: clamp(3px, 1.2vw, 14px); height: min(58vh, 520px); }          /* 贴着容器底边放，不套卡片 */
.col { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: flex-end; text-align: center; cursor: pointer; }
.col b { font: 500 clamp(15px, 1.9vw, 26px)/1.5 var(--num); color: var(--ink-2); }
.col div { display: flex; flex-direction: column-reverse; gap: 2px; height: calc(var(--v) * 100%); border-radius: 10px 10px 0 0; overflow: hidden; transform-origin: bottom; animation: rise .48s var(--ease) backwards; animation-delay: calc(var(--i) * 35ms); }
.col i { flex: var(--p) 1 0; background: color-mix(in oklab, var(--ink) 11%, transparent); transition: background-color .16s; }
.col i.peak { background: color-mix(in oklab, var(--fill) 45%, transparent); }                                    /* 每根里最高的那一段 */
.col.on b { color: var(--ink); } .col.on i { background: color-mix(in oklab, var(--ink) 20%, transparent); } .col.on i.peak { background: var(--fill); }
.col span { padding: 8px 0; font-size: var(--t4); color: var(--ink-2); } .col.on span { color: var(--ink); font-weight: 600; }
@keyframes rise { from { transform: scaleY(0); } }
```

```js
/** rows：[{ name, parts: [从下往上每段的数] }]，hot：强调第几根 */
const columns = (rows, hot) => { const sum = (r) => r.parts.reduce((a, b) => a + b, 0), top = Math.max(...rows.map(sum)); return `<div class="cols">${rows.map((r, i) => `<button class="col${i === hot ? ' on' : ''}" aria-label="${r.name} ${sum(r).toFixed(1)}" style="--i:${i}"><b>${sum(r).toFixed(1)}</b><div style="--v:${((sum(r) / top) * 0.84).toFixed(3)}">${r.parts.map((p) => `<i class="${p === Math.max(...r.parts) ? 'peak' : ''}" style="--p:${p}"></i>`).join('')}</div><span>${r.name}</span></button>`).join('')}</div>`; };
// box.innerHTML = columns([{ name: '周一', parts: [1.2, 2.1, 2.8, 4.9] }, …], 5)。点哪根就把 .on 换过去，旁边的数字跟着换
```

占屏幕一半以上。只有一根是满色的，结论写在图上面，说的就是那一根。不分段就只传一个数。

### J 色带排行：字写在色带上

```css
.rank li { position: relative; display: flex; align-items: center; gap: 10px; min-height: 50px; padding: 0 14px; margin-bottom: 3px; }
.rank li::before { content: ''; position: absolute; z-index: -1; inset: 0 auto 0 0; width: max(6px, calc(var(--v) * 100%)); border-radius: 9px; background: color-mix(in oklab, var(--ink) 9%, transparent); }
.rank li:first-child::before { background: color-mix(in oklab, var(--fill) 34%, transparent); }
.rank { isolation: isolate; } .rank .num { margin-left: auto; font-size: 20px; }
```

```js
const rank = (items) => `<ol class="rank">${items.map(([name, n]) => `<li style="--v:${(n / items[0][1]).toFixed(3)}">${name}<span class="num">${n}</span></li>`).join('')}</ol>`;   // 从多到少排好再传
```

一条带子同时说了是谁、排第几、差多少，不用图例，不用百分比，也不用横线。

### K 招牌：图标放到半屏大

```css
.sign { position: absolute; right: -12%; top: -20px; width: min(88%, 40vh); height: auto; stroke-width: 1.3; color: var(--fill); }   /* 切掉一角才有劲 */
.board { position: relative; overflow: hidden; background: color-mix(in oklab, var(--fill) 20%, var(--bg)); }
```

```html
<div class="board"><svg class="sign" data-icon="水"></svg><!-- 大字压在左下角空的地方 --></div>
```

最省事，也最不会画坏。只用在手机上一次看一件的页面、空状态、活动页；**天天用的列表和后台不要用**，占地方，又不带来信息。用自带图标里和这件事最像的那个，一类一个图标、一个颜色（在外层写 `--fill: oklch(60.5% .15 色相)`），换一件就换一块招牌。只放一个，别排成一排。

## 质感细节

- **影子两层**：近的一层小而淡，远的一层大而更淡，都带一点底色的色相，不用纯黑。`--shadow` 已经是这样。
- **深色里的浮层**加一圈 `.5px` 亮边（`--rim`），不然和底糊在一起。
- **选中框**放在任何颜色上都看得清：`box-shadow: inset 0 0 0 1px rgb(10 16 28 / .55), inset 0 0 0 3.5px #fff, inset 0 0 0 4px rgb(10 16 28 / .3)`。
- **软边**：内容滚到头、被别的东西挡住的地方，用遮罩淡掉，不留半截字：`mask-image: linear-gradient(transparent, #000 48px)`。
- **相邻的块**留 1.5–2px 的缝，比画线干净。
- **渐变只用在有光的地方**：天、水、金属、液体。方向一致，中间多加一两个色阶，不要有明显的边。
- **大字收紧字距**，`-.02em` 到 `-.05em`；小字不要拉开字距。
- **颗粒**只用在纸和布上，浓度 5% 到 9%，看得出来就太多了。
- **只换一块的颜色**：给那个元素同时写 `data-theme="light"`（或 `dark`）和新的 `--hue`、`--hue-a`，光写 `--hue` 不会变。

## 常见失手

| 看到 | 改法 |
|---|---|
| 米白底、极细的大数字、拉开字距的小灰标签、一条条细横线、装饰圆圈 | 这是现在最常见的 AI 样子。底色从主角取，数字用 500，标签删掉或换图标，横线换成留白 |
| 四个带图标的小卡片拼成格子 | 去掉卡片，写成两三行「图标加字」 |
| 选中的放大或上移，被裁掉一条边 | 横滑的容器上下各留 10px `padding`，再用负 `margin` 抵掉 |
| 首屏上半是标题，下半才有画面 | 画面铺满，字压在它空的地方 |
| 每块都配一个图标 | 图标只给要认的动作和重复的标签 |
