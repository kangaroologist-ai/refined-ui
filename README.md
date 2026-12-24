# refined-ui

给 AI agent 用的界面设计 skill。照它做出来的页面：**字少，按钮少，有主次，好看也好用**。

它专门照顾能力弱一点的模型。规则不靠模型自己悟，都写成了三样东西：能填的空（方向卡）、能直接改的草稿、能跑的检查脚本。

![同一道题，三个小模型自己做的，和照 skill 做的](docs/compare-desktop.png)

*同一道题：物业维修单，先处理哪几单。左边是小模型自己做的，右边是同一个模型读完这份 skill 再做的。*

[安装](#安装) · [怎么用](#怎么用) · [它怎么干活](#它怎么干活) · [核心规则](#核心规则) · [六份草稿](#六份草稿) · [检查脚本](#检查脚本) · [实测](#实测) · [还不行的地方](#还不行的地方) · [目录](#目录结构) · [出处和许可](#出处和许可) · [English](#english)

## 安装

一条命令，需要 Node 22.20 以上。它会问你装给哪几个 agent：

```bash
npx skills add kangaroologist-ai/refined-ui -g
```

以后更新用 `npx skills update -g`。不想用 npx，就自己拷：

```bash
git clone https://github.com/kangaroologist-ai/refined-ui.git
```

```bash
mkdir -p ~/.agents/skills && cp -R refined-ui/skills/refined-ui ~/.agents/skills/
```

| 用哪个 agent | 放哪 |
|---|---|
| [Codex](https://developers.openai.com/codex/skills)、[DeepSeek 的 Deep Code](https://api-docs.deepseek.com/quick_start/agent_integrations/deepcode/)、[OpenCode](https://opencode.ai/docs/skills) | `~/.agents/skills/refined-ui` |
| Claude Code | `~/.claude/skills/refined-ui` |
| 不支持 skill 的 | 随便放，用的时候让它先读 `SKILL.md`，见下一节 |

检查脚本要用浏览器截图，在你的项目里装一次 Playwright：

```bash
npm i -D playwright && npx playwright install chromium
```

不装也能用，只是少了自动检查。

## 怎么用

装好以后正常说话就行。提到做页面、改界面、太丑、字太多，会自动选 skill 的 agent 就会启用它。也可以点名：

```text
用 refined-ui 做一个订羽毛球场的页面，手机上用。最想知道今晚还有没有场、几点、哪片。
```

```text
用 refined-ui 把这个后台的字和按钮减一轮，功能一个都别丢。
```

```text
用 refined-ui 的检查脚本查一下这个页面，「不过」的全改掉。
```

不支持 skill 的 agent，在前面加一句：

```text
先完整读 ~/.agents/skills/refined-ui/SKILL.md，再严格照它做：……
```

需求里写清三件事，结果会好很多：**谁、在哪用**；**打开后最想知道什么**；**真实的数据**。

## 它怎么干活

| 步 | 做什么 | 做到什么算完 |
|---|---|---|
| 1 | 写方向卡：谁用、排第一的是什么、主角、签名、颜色…… | 每行都填了 |
| 2 | 挑一份最接近的草稿改起，先改三个色相 | 没有另写颜色、字号、圆角、阴影 |
| 3 | 换成真实数据和自己的画面 | 没给的事实一句不编；三秒内看得懂 |
| 4 | 补齐状态 | 空、加载、失败、超长、很多条都试过 |
| 5 | 加交互和动效 | 每个动作都有反馈，能打断 |
| 6 | 跑检查脚本 | 「不过」是 0 条 |
| 7 | 打开截图，逐条回答十二个问题 | 有「否」就回去改 |
| 8 | 再减一轮 | 又删掉至少两样东西 |

方向卡是最要紧的一步。它逼模型先想清楚，再写代码：

```text
谁、在哪用：宠物医院前台，电脑一天开着，隔着柜台瞄
打开后最想知道的一件事：下一个该看谁，交给谁
排第一的：豆包，因为【巧克力对狗有毒，每拖一分钟都更糟】，哪怕它刚来 6 分钟
主角：还没人管的那一列
签名：内容里的【轻重】变成界面里的【字的大小】，越急越大，不用标签
点开才有的：无。列表里已经说完了，所以不开详情，在那一行上做完
```

## 核心规则

**减法排在最前面，和别的规则冲突时听它的：**

1. 能靠设计和交互说清的，不写字。
2. 能靠图标说清的，不写字。每一行都重复的字，最先换成图标。
3. 能由交互解决的，不放按钮。内容本身能点、能拖、能滑，就让人直接动它。
4. 同一个信息，挨得近的地方只说一次。

**然后是这些：**

- **地方要配得上信息。** 占得越大，说的事就要越多、越要紧。
- **点开要多出新东西。** 说不出两样列表里没有的，就不开详情，在那一行上做完。
- **位置照习惯摆。** 列表在左，详情在右；要破习惯，得说得出好处。
- **画面要说得出它在说什么。** 水位说的是喝了多少，柱子说的是哪天忙。说不出来就是装饰，删掉。
- **谁排第一，看拖着会不会更糟。** 不按编号，也不只按等了多久。
- **动之前先过两关。** 一天用几次？为什么动？上百次的操作不加动画，说不出理由的也不动。
- **不编。** 没给的事实不写；能算的让代码算，不让模型心算。
- **减过头也是错。** 做决定要用的、出错的原因、花钱和不能反悔的后果，必须留。

![两种列表的做法](docs/list-layouts.png)

*上：没有新信息，就不开详情。越急的字越大，右边是谁手上有什么活，空着的那位按钮是实心的。下：点开有新东西，才分左右。右边只写左边没有的：什么花、几枝、是谁、留言。*

每条规则的做法、数值和例子都在 [`SKILL.md`](skills/refined-ui/SKILL.md) 和 [`references/`](skills/refined-ui/references) 里。

## 六份草稿

弱一点的模型从空白页写起，多半写成一排一样大的卡片。所以这里备了六份能直接改的草稿，做哪类就拷哪份：

![六份草稿](docs/drafts.png)

| 草稿 | 适合 | 画面在说什么 |
|---|---|---|
| [`queue.html`](skills/refined-ui/assets/start/queue.html) 候诊 | 工单、待办、审批、后台 | 字越大越急 |
| [`list.html`](skills/refined-ui/assets/start/list.html) 送花单 | 订单、邮件、收藏 | 几枝花就是几朵 |
| [`tool.html`](skills/refined-ui/assets/start/tool.html) 喝水 | 计时、计数、打卡 | 水面多高就是喝了多少，能直接拖 |
| [`board.html`](skills/refined-ui/assets/start/board.html) 奶茶店 | 看板、周报 | 一天一根柱子，从下往上是从早到晚 |
| [`form.html`](skills/refined-ui/assets/start/form.html) 剪头发 | 预订、选时间 | 有空的时候才看得见天 |
| [`site.html`](skills/refined-ui/assets/start/site.html) 露营 | 落地页、活动、报名 | 左右拖，就是从傍晚过到天亮 |

另外有一份大一点的例子 [`example-day.html`](skills/refined-ui/assets/example-day.html)，演示底部抽屉、横滑卡片和天色横着刷过来。

草稿里样式和图标是用记号写的，要先合成一下才能看：

```bash
node skills/refined-ui/scripts/pack.mjs skills/refined-ui/assets/start/tool.html tool.html
```

合成出来是一个不依赖任何东西的 HTML，双击就能打开。

## 检查脚本

```bash
node skills/refined-ui/scripts/check.mjs index.html --kind app
```

写文件名或网址都行。它用真的浏览器打开页面，从 320 到 1280 换着宽度看，横滑的卡片真的滑一下，列表真的点开一行，一共查五十多项，最后把各种尺寸的截图拼成一张 `check/总图.png`。

拿一个故意做坏的页面试，它是这么说的（节选）：

```text
✗ 不过  首屏字数：188 字（≤45 合格）。最长的：今天需要浇水的植物有 3 盆，请点击下方的按钮完…
✗ 不过  首屏控件：8 个（≤4 合格）：开始使用、了解更多、添加植物、设置提醒、查看全部…
✗ 不过  没有教人操作的字：今天需要浇水的植物有 3 盆，请点击。删掉，改成一眼能看出来能点、能滑
✗ 不过  首屏 点击区都不小于 44：开始使用 72×30；了解更多 72×30；添加植物 72×30…
✗ 不过  320x568：横向多出 140px
✗ 不过  滑动后停在整张：差 89.0px 差 57.0px 差 128.0px 差 63.0px
有 17 条必须改，16 条看看。截图：check/总图.png
```

| `--kind` | 查什么样的页面 | 特别看 |
|---|---|---|
| `app`（默认） | 手机上的工具 | 首屏 45 字、4 个控件以内，有没有画面 |
| `list` | 列表、工单、后台 | **会点开一行**：占了地方又没多出新东西，就不过 |
| `board` | 看板 | 首屏 110 字以内，有没有主图 |
| `form` | 表单、预订 | 控件数、点击区 |
| `site` | 落地页 | 首屏有没有画面，套话 |
| `read` | 阅读 | 行长、行高 |

空的、超长的状态也能一起查：`check.mjs index.html --kind list '?empty=1' '?data=worst'`。

脚本查得出毛病，查不出好不好看。所以还有十二个要人看着截图回答的问题，在 `SKILL.md` 第 9 节。

## 实测

三个小模型，同一道题先自己做一遍，再读完这份 skill 做一遍，用同一个检查脚本打分。A 能自己跑命令、看自己的截图；B 和 C 只让写代码，看不到自己做成什么样，检查结果由外面转告它，改一次。

| 题 | 模型 | 自己做 | 照 skill 做 |
|---|---|---|---|
| 维修单（电脑） | A | 5 条必须改，首屏 190 字 | 0 条，112 字 |
| | B | 10 条，266 字 | 0 条，90 字 |
| | C | 5 条，113 字 | 0 条，90 字 |
| 菜谱（手机） | A | 1 条，67 字 | 0 条，25 字 |
| | B | 4 条，47 字 | 0 条，29 字 |
| 订球场（手机） | A | 没测 | 0 条，29 字 |

![手机上的两道题](docs/compare-phone.png)

*前四张是菜谱，最后一张是订球场。菜谱这题 A 自己做得就不差，照 skill 做的好处是字大、按钮少，隔着灶台也看得清。*

看这些数字时要知道：

- **维修单和菜谱是边测边改规则用的题**，成绩会偏好看。订球场没有专门为它改过规则。
- **打分的就是 skill 自带的脚本。** 它只说明有没有毛病，不说明好不好看。好不好看请直接看图。
- **样本很小。** 定稿前后每题每个模型各跑一次，是什么样就放什么样，没有挑。首图里也看得到没做好的地方：C 每一行都用了同一个扳手图标，脚本提醒了，它没改。
- **有代价。** A 照 skill 做，token 大约是自己做的 1.7 倍，时间是 2.5 到 3.6 倍。

<details>
<summary>三道题的原文</summary>

**维修单**：做一个物业维修单的后台列表页，物业的人在电脑上用，一天开着看。单个 index.html，不联网、不用外部库。最想知道现在该先处理哪几单。能把一单标成修好，能派给师傅（老周、小秦、阿鹏）。数据写死，现在按今天 09:40 算：① 2 号楼 1503 卫生间漏水，楼下也渗了，今天 08:10 报的，没派；② 5 号楼电梯关门有异响，昨天 21:40 报的，派给老周，正在修；③ 1 号楼 602 门禁卡刷不开，今天 09:25 报的，没派；④ 地下车库 B2 灯坏了三盏，前天报的，没派；⑤ 3 号楼 1101 厨房插座跳闸，今天 07:50 报的，派给小秦，还没去；⑥ 花园南门门锁生锈，4 天前报的，没派；⑦ 2 号楼 301 暖气不热，昨天 18:30 报的，派给阿鹏，还没去；⑧ 5 号楼大堂玻璃门掉漆，6 天前报的，修好了。要高级一点，字和按钮都少，动起来顺。

**菜谱**：做一个做菜时看的菜谱页，手机立在灶台边看，手是湿的。单个 index.html，不联网、不用外部库，没有照片。菜是番茄牛腩，2 人份，约 90 分钟。材料：牛腩 500 克、番茄 4 个、洋葱半个、姜 3 片、八角 1 个、生抽 2 勺、冰糖 10 克、盐少许。步骤：① 牛腩切 3 厘米的块，冷水下锅，煮开撇沫，5 分钟；② 番茄两个切块、两个切碎，洋葱切丝，5 分钟；③ 洋葱炒软，下番茄碎炒出红油，4 分钟；④ 下牛腩、姜、八角、生抽、冰糖，加热水没过，小火炖 60 分钟；⑤ 下番茄块，再炖 10 分钟；⑥ 大火收汁，加盐，3 分钟。要能看清现在做到哪一步，计时要能用。要高级一点，字和按钮都少，动起来顺。

**订球场**：做一个小区羽毛球馆订场地的页面，手机上用。单个 index.html，不联网、不用外部库。一共 4 片场地，每天 9 点到 22 点，一次订 1 小时或 2 小时；工作日白天 30 元一小时，18 点以后和周末 60 元一小时。能看未来 7 天（今天是周三，1 月 14 日）。数据写死，大概这样：晚上 19 到 21 点基本都满，只剩 3 号场 20 点空着；周末上午也很满；工作日白天很空。最想知道今晚还有没有场、几点有、哪片，然后订下来。要高级一点，字和按钮都少，动起来顺。

</details>

## 还不行的地方

- **没测过 Codex 和 DeepSeek。** 上面三个小模型是同一家的，别家的表现还不知道。
- **没上真机。** 草稿在 Chromium 和 WebKit（Safari 用的内核）里都试过，iPhone 上的惯性滚动、键盘弹起、刘海没有验证。
- **看不到自己截图的模型，画面容易出岔子。** 所以规则里不许它自己发明画面，只能抄现成的画法。
- **检查脚本会误报。**「不过」基本是真问题；「看看」只是提醒，说得出理由就可以不改。
- **按中文界面写的。** 字数标准、套话名单、单位写法都是给中文定的，英文界面要自己换算。
- **草稿是纯网页。** 用 React、Vue、小程序的，结构和样式能照搬，脚本要换成框架的写法。

用着发现哪条不合理，欢迎开 issue，最好附一张截图。这里的好几条规则，都是看着图觉得不对劲才补上的。

## 目录结构

```text
skills/refined-ui/
├── SKILL.md            正文：八步、方向卡、减法、样式、版式、交互、动效、状态、文案、检查、常见毛病
├── references/
│   ├── less.md         少字少按钮：对照表、手势怎么让人发现、什么不能减
│   ├── art.md          没有照片时画面怎么来：十一种能直接抄的画法
│   ├── mobile.md       手机上的坑，多数是 iPhone 的
│   ├── motion.md       动效：该不该动、时长、曲线、手势、打断
│   ├── examples.md     五张填好的方向卡
│   └── principles.md   原则、怎么查、出处
├── assets/
│   ├── start/          六份草稿
│   ├── base.css        基础样式：改三个色相，整套颜色跟着变，深浅色都有
│   ├── icons.json      284 个图标，能用中文找
│   ├── numerals.woff2  窄体数字，7 KB
│   └── example-day.html
└── scripts/
    ├── pack.mjs        草稿合成一个不依赖别的文件的 HTML
    ├── check.mjs       检查
    └── icon.mjs        按中文意思找图标：node icon.mjs 浇水 时间
```

`base.css` 里字和底色的对比度，按 0–360 每 10 度的色相都算过，正文都在 4.5 以上。换成任何颜色都看得清。

项目已经有自己的设计规范，就以它的为准：不引入 `base.css`，只用减法、版式、交互、动效、文案和检查这几部分。

## 出处和许可

正文、草稿和脚本用 [MIT](LICENSE) 许可。图标和数字字体来自别的项目，保留各自的许可，原文放在 [`assets/`](skills/refined-ui/assets) 里。用到的和参考过的：

| 来源 | 用了什么 | 许可 |
|---|---|---|
| [emilkowalski/skills](https://github.com/emilkowalski/skills) | 动效和手势的原则，用自己的话总结 | MIT |
| [op7418/Humanizer-zh](https://github.com/op7418/Humanizer-zh) | 文案去 AI 腔的原则，用自己的话总结 | MIT |
| [Tabler Icons](https://tabler.io/icons) | `icons.json` 里的图标 | MIT |
| [Barlow](https://github.com/jpt/barlow) | `numerals.woff2`，只留了数字和几个符号 | SIL OFL 1.1 |

## English

**refined-ui** is a design skill for coding agents, written in Chinese and aimed at weaker models. It turns taste into things a model can follow: a direction card to fill in, six starter drafts to edit, and a Playwright script that checks about fifty points, including whether opening a list row actually shows anything new.

Main ideas: cut words and buttons first; give space only to things that carry information; keep familiar positions (list left, detail right); a picture must say something or go.

Install with `npx skills add kangaroologist-ai/refined-ui -g`. The instructions are in Chinese; agents can still apply them to pages in any language, but some checks and copy rules are specific to Chinese text.
