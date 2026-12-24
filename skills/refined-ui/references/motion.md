# 动效配方

目录：先问动不动 · 曲线 · 几样东西一起动 · 手势 · 打断测试 · 一个进度管所有 · 停稳再动布局 · 横着刷过来 · 进场 · 换页时照片接过去 · 数字变化 · 打勾 · 性能

## 先问动不动

| 一天用几次 | 怎么办 |
|---|---|
| 上百次：快捷键、打字、切标签 | 不动。键盘触发的一律不动 |
| 几十次：列表、悬停 | 只变颜色或透明度，不超过 .15 秒 |
| 偶尔：菜单、抽屉、提示 | 正常动 |
| 头一次：引导、完成、庆祝 | 可以讲究一点，只来一次 |

界面里的动画多半是「可以不要」。拿不准就先不加，加了要说得出它帮人看懂了什么。

## 曲线

- 出现、放手：`--ease-out` `cubic-bezier(.23, 1, .32, 1)`，一开始就快，立刻有反应。
- 在屏幕上移动、展开：`--ease` `cubic-bezier(.32, .72, 0, 1)`，像 iPhone 的抽屉。
- 一直转的：`linear`。不要用默认的 `ease`，也不要弹来弹去。
- 不要用 `ease-in`：它起步慢，偏偏慢在人盯着看的那一刻。
- 出现时从 .9–.97 开始放大加淡入，不要从 0 开始，没有东西是凭空冒出来的。
- 消失比出现快三成。菜单从按钮那一角长出来：`transform-origin` 指向按钮。

`base.css` 里现成的：`.press`（按下）、`.pop`（菜单）、`.fold`（展开）、`.toast`（提示）。下面是别的。

## 几样东西一起动

先给每样东西定个角色：**主角**先动、动得最多；**配角**跟着、动得少；**装饰**只淡入；**其余**不动。两样都想当主角，是主次没分清，动画救不了。

- 默认一起动。只有先后本身有意思（先画框再打勾）才排队，后一个在前一个快结束时就开始。
- 一个容器只进场一次：抽屉滑上来时，里面的东西已经在了，不要再一行一行出来。
- 要错开，就 30–80 毫秒一个，加起来不超过 300 毫秒，按重要程度排，间隔不必一样。
- 走掉的东西马上让出位置，别人边补位它边淡出。
- 动画不能挡住操作：看得见就点得了。

## 手势

两个阶段，规则相反。手指按着：位置一比一跟手，没有曲线、没有时长。松手：带着松手那一刻的速度走完。

- 关掉或翻页，看距离，也看速度：轻轻一甩就该算，不必拖过一半。
- 拖过头要越来越沉，不要硬停。
- 开始拖以后 `setPointerCapture`，手指滑出去也接着跟；第二根手指忽略。
- 每次移动直接写那个元素的 `transform`，不要改父级的 CSS 变量，不要触发框架重渲染。
- 长按确认的进度用 `linear`，松手马上弹回。
- 悬停效果包在 `@media (hover: hover) and (pointer: fine)` 里，不然手机点过以后会粘住。

能用原生滚动加吸附就别自己写手势，见 `mobile.md`。

## 打断测试

动画做完，逐个这样折腾一遍：

- 打开到一半就关，关到一半再开。应该从当前位置掉头，不跳。
- 一秒内连点五下。最后停在最后一下的状态。
- 没走完就去点别的。点得到。
- 按 Esc。关得掉，焦点回到原来的按钮。

跳了，多半因为用了 `@keyframes`（每次都从头放），换成两个状态之间的 `transition`。点不动，多半因为写了「正在播放」的锁，删掉。只有转圈、只放一次的进场适合 `@keyframes`。

## 一个进度管所有

手指或滚动带来的变化，全部从同一个数算出来。镜头、颜色、指示框、小圆点就永远同步，还能随时停、往回走。

```js
let p = 0, last = 0, raf = 0;                       // p：走到第几个，带小数
const wake = () => { raf ||= requestAnimationFrame(frame); };
function frame(now) {
  raf = 0;
  const want = row.scrollLeft / step(), dt = Math.min(50, now - last); last = now;
  p = Math.abs(want - p) < .0015 ? want : p + (want - p) * (1 - Math.exp(-dt / 45));  // 滚动事件来得不匀，追上去才顺
  paint(p);                                         // 所有东西都在这里按 p 摆
  if (p !== want) wake();
}
row.addEventListener('scroll', wake, { passive: true });
```

点一下跳到远处时没有手指可跟，就按时间推同一个 `p`，400–600 毫秒，途中再点就从此刻的位置重新出发。

## 停稳再动布局

滑动途中只动 `transform` 和颜色。换高度、插内容、改网址、换主题，都等停稳：

```js
let held = false, rest = 0;
const settle = () => { clearTimeout(rest); if (!held) rest = setTimeout(check, 140); };
const check = () => { const x = row.scrollLeft, me = rest;
  requestAnimationFrame(() => requestAnimationFrame(() => { if (me !== rest || held) return; x === row.scrollLeft ? sit() : settle(); })); };
for (const t of ['touchstart', 'touchend', 'touchcancel']) document.addEventListener(t, (e) => { held = e.touches.length > 0; settle(); }, { passive: true, capture: true });
row.addEventListener('scroll', settle, { passive: true });
function sit() { const q = row.scrollLeft / step(), to = Math.round(q); if (Math.abs(q - to) > .01) { row.scrollTo({ left: to * step(), behavior: 'smooth' }); return; } /* 这里才能改布局 */ }
```

## 横着刷过来

两个状态的颜色或画面，像一道滤镜跟着手指刷过去。做法：下面是旧的，上面叠一层新的，外层带一道软边左右移动，里层反着移动，内容就留在原地。全程只动位移。

```css
.sweep { position: absolute; inset: 0 auto 0 0; width: calc(100% + 120px); overflow: hidden; pointer-events: none; mask-image: linear-gradient(90deg, transparent, #000 120px); }
.sweep > .hold { position: absolute; inset: 0 auto 0 0; width: calc(100% - 120px); }
```

```js
const e = W + 60 - t * (W + 120), x = Math.round(e - 60);        // t：0 在右边外面，1 盖满。取整，不然边上有细线
sweep.style.transform = `translateX(${x}px)`; hold.style.transform = `translateX(${-x}px)`;
```

浮在上面的按钮，看交界有没有过自己的中点，过了就换色，换色用 .14 秒，慢了会拖尾。

## 进场

只在第一次打开时来一次，最多六个东西错开：

```css
.in > * { animation: in .34s var(--ease-out) backwards; animation-delay: calc(var(--i, 0) * 40ms); }
@keyframes in { from { opacity: 0; transform: translateY(8px); } }
```

位移不超过 8px。从 30px 以下飞上来、一块接一块淡入，是最常见的廉价动效。

## 换页时照片接过去

列表里的照片放大成详情的头图，人就知道自己从哪来：

```js
const morph = (from, to, change) => {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
  from.style.viewTransitionName = 'pic';
  document.startViewTransition(() => { from.style.viewTransitionName = ''; change(); to.style.viewTransitionName = 'pic'; }).finished.finally(() => { to.style.viewTransitionName = ''; });
};
```

```css
::view-transition-group(pic) { animation-duration: .34s; animation-timing-function: var(--ease); }
::view-transition-old(pic), ::view-transition-new(pic) { height: 100%; object-fit: cover; }
```

## 数字变化

数字加 `.num`（等宽），变的时候不会左右晃。大数字从旧值滚到新值，.4 秒以内；小数字直接换，不滚。

## 打勾

圆圈填满加对勾画出来，两件事同时：

```css
.done svg path { stroke-dasharray: 1; animation: ink .28s var(--ease-out); } @keyframes ink { from { stroke-dashoffset: 1; } }   /* path 上写 pathLength="1" */
```

## 性能

- 一帧里先读完所有尺寸，再一起写。读写交替会反复重排。
- `will-change: transform` 只给真的在动的那几个。
- 静止时动画循环要停。检查：停下来两秒后，`requestAnimationFrame` 不应该还在跑。
- `filter: blur`、大面积 `backdrop-filter`、每帧改渐变，手机上都贵。
- 尊重「减少动态效果」：`base.css` 末尾已经处理了 CSS 部分；脚本里的位移动画也要判断一次。
