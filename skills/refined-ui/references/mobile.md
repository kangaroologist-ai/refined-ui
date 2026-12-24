# 手机页面

目录：开头几行 · 布局 · 底部抽屉和横滑卡片 · iPhone 上的坑 · 真机清单

## 开头几行

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="和页面最上面同色">
```

- 高度写 `100dvh`，前面留一行 `100vh` 给老浏览器。只写 `100vh`，底部会被地址栏挡住。
- 固定在边上的东西都要让开刘海和底部横条：`top: max(12px, env(safe-area-inset-top))`，`bottom: max(16px, env(safe-area-inset-bottom))`。
- 输入框字号不小于 16px，不然 iPhone 一点就放大整页。数字用 `inputmode="numeric"`，电话 `type="tel"`。
- 加一行 `document.addEventListener('touchstart', () => {}, { passive: true })`，iPhone 上 `:active` 才有反应。
- 没有悬停。所有靠 `:hover` 才看得到的东西，手机上等于没有。

## 布局

- 单手拿着时，拇指够得到的是下面六成。常用动作放下面，右上角只放菜单这类不常用的。
- 左右边距 16–20px。只有一个主要动作时，按钮贴底、通栏。
- 主角尽量占到屏幕七成：把细节收进底部抽屉，收着时只露出一行标题加一条照片，拉起后主角还留三分之一。
- 横屏（高度小于 520px）改成左边卡片、右边主角。

## 底部抽屉和横滑卡片

用原生滚动加 `scroll-snap`，不要自己写手势物理：系统的惯性和回弹自己写不出来。完整能跑的例子在 `assets/example-day.html`，标着「照抄」的几段可以直接搬。只搬需要的部分，别的界面不要套成这个样子。

要点：

```css
.sheet { position: fixed; inset: 0; overflow: hidden auto; pointer-events: none; }  /* 空白处的触摸落到下面的主角上 */
.sheet.live { scroll-snap-type: y proximity; }                 /* 布局好了再加 .live */
.deck  { display: flex; overflow: auto hidden; scroll-snap-type: x mandatory; scroll-padding-inline: 20px; padding-inline: 20px; gap: 10px; }
.slide { flex: 0 0 100%; scroll-snap-align: start; scroll-snap-stop: always; }     /* 一次只走一张 */
```

## iPhone 上的坑

都是真机上踩过的，症状在前。

| 症状 | 原因 | 改法 |
|---|---|---|
| 横滑的卡片停在两张中间 | 滑动途中改了布局（高度、字号、插入内容），系统的吸附就断了 | 改布局等停稳：最后一次滚动过去 140 毫秒、手指已离开、再看两帧位置没变，才动手。再加一道补位：停在半路就 `scrollTo` 到最近一张 |
| 打开页面，抽屉自己升起来 | 布局没算完就开了吸附 | 第一帧之后再加 `scroll-snap-type` |
| 抽屉拉起后往下看，一松手被拽回去 | 吸附区太大，只要还露着一点就往回吸 | 收着的吸附点做成 1px 的线；拉起的吸附区盖满整屏 |
| 滑过去差一点点没对齐 | 卡片宽带小数，`offsetLeft` 取整了 | 用 `getBoundingClientRect()`，比较时留 0.01 的余地 |
| 拖着拖着手势断了 | 每帧都在用脚本摆位置，打断了正在进行的手势 | 手指按着时不要动它；位置没变就别再设一次 |
| 页面跟着一起滚 | 内层滚到头，外层接着滚 | `overscroll-behavior: contain` |
| 固定的按钮被键盘顶飞 | 键盘改了可视区 | 监听 `visualViewport` 的 `resize`，或者让按钮跟着内容走 |
| 长按出现选字、放大镜 | 默认行为 | 只给拖拽的控件加 `user-select: none; -webkit-touch-callout: none` |
| 按钮按下没反应 | 没有触摸监听 | 见上面那行 `touchstart` |
| 点过以后悬停效果粘着不走 | 触屏会假装有悬停 | 悬停样式包在 `@media (hover: hover) and (pointer: fine)` 里 |
| 点一下闪一块灰 | 系统自带的点击高亮 | `-webkit-tap-highlight-color: transparent`，同时一定要写 `:active` |
| 第一次打开，图形只画出一半，点一下才好 | 遮罩里把 SVG 图片和渐变叠成两层，iPhone 首次绘制会漏掉一层 | 裁形状用 `clip-path: polygon()`；要用遮罩就只放一层，或者全用渐变 |
| 夜里状态栏发白 | `theme-color` 没跟着换 | 换主题时一起改这个标签 |

手机忙着画图时会一时没有滚动事件，看上去像停了。所以「停稳」要再看两帧才算数。

## 真机清单

桌面浏览器的手机模式测不出这些。没有真机就写「没在真机上试过」。

1. 快滑、慢滑、滑一半松手、滑动中点一下，都停在整张。
2. 滑完马上做别的（拖主角、往上推、点按钮），都有反应。
3. 输入框弹出键盘，要用的按钮还看得见。
4. 横过来、转回去，位置没丢。
5. 开着「减少动态效果」和最大字号，还能用。
6. 太阳底下看得清次要文字。
