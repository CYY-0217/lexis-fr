# Lexis FR · 数据归档与交接

> 面向下一个接手的人（或 agent）。
> 当前构建：`20261210g`
> 先读：`ARCHITECTURE.md`（技术栈与工程复盘）
> 数据层现状：**没有后端，没有数据库，没有账号；全部本地优先。**

## 一、一句话说清数据架构

- **内容数据**是静态文件，随 App 一起发布：`data/words.js`、`forms.js`、`books.js`、`grammar.js`、`pairs.js`、`credits.js`。
- **用户数据**只存在浏览器 `localStorage` 的一个 key：`lexisfr.state.v2`。
- **没有服务端**：GitHub Pages 只托管静态文件；不上传进度、不做账号、不做云同步、没有埋点。
- **备份方式**：设置 → Export backup 下载一个 JSON；Import backup 整体覆盖恢复。
- **跨设备**：手动导出/导入；Mac 和手机不自动同步。

这套设计是刻意的：单用户、离线优先、零运维。除非明确要做多设备同步，否则不要加后端。

## 二、数据分两层

### 1. 内容数据（只读，随版本发布）

| 文件 | 内容 | 变更影响 |
|---|---|---|
| `data/words.js` | 2,000 词条：IPA、性数、释义、例句、近反义、变位 | 词条 `id` 是进度主键，不能随意改 |
| `data/forms.js` | 18,498 条屈折形式 → 词元 | 影响例句点词与按形式搜索 |
| `data/books.js` | 词书选择器、内容词过滤、单元 | 影响默认词书与排序 |
| `data/grammar.js` | 67 虚词、37 高频词搭配、语法题 | 词典与复习语法题 |
| `data/pairs.js` | 73 组搭配对比 | 词典对比条 |
| `data/credits.js` | 数据来源与许可 | 合规展示 |

发布新词库时，**保留旧词条 id**。删词不会删本地记录，但该记录会变成“找不到词”的孤儿；改 id 会让旧进度对不上。扩词是安全的，改 id 不是。

### 2. 用户数据（可写，localStorage）

主键：`lexisfr.state.v2`
旧版兼容：`lexisfr.state.v1`（没有 v2 时读取一次）

顶层结构：

```json
{
  "v": 2,
  "settings": { "...": "见第五节" },
  "bookId": "a2",
  "unitFrom": 1,
  "unitTo": 0,
  "words": { "pomme": { "...": "见第三节" } },
  "daily": { "2026-12-10": { "new": 20, "review": 30, "correct": 45, "total": 50, "ms": 900000 } },
  "streak": { "last": "2026-12-10", "count": 5 },
  "sentences": { "pomme|0": { "fr": "...", "en": "...", "wordId": "pomme", "src": "...", "at": 0 } },
  "customBooks": [],
  "session": null,
  "lastBackup": 0
}
```

## 三、词记录（`state.words[id]`）

只为“接触过”的词创建记录。视图只读时用 `store.peek(id)`，不要用 `store.word(id)`，否则会凭空生成记录、撑大存储。

| 字段 | 含义 |
|---|---|
| `stage` | `new / learning / review / done / known` |
| `correct` | 当前连答次数（学习阶段） |
| `ease` | 难度系数，默认 2.5，范围 1.3–3.2 |
| `interval` | 复习间隔（天） |
| `due` | 下次到期时间戳（ms） |
| `reps` | 复习次数 |
| `lapses` | 遗忘次数 |
| `lastSeen` | 最后作答时间戳（ms） |
| `starred` | 是否加入生词本 |
| `note` | 个人笔记，最长 2,000 字符 |
| `accentMiss` | 重音错次数 |
| `wrong` | 拼写/作答错误次数，答对后清零 |

语义约定：

- `stage=known` 不进入学习/复习队列；`done` 是掌握。
- `correct` 是“连续答对”；答错清零。
- 复习间隔 > 100 天判定 `done`。
- 词记录是调度的事实来源；UI 不自己算间隔。

## 四、其他数据

### 每日记录 `state.daily[YYYY-MM-DD]`

```json
{ "new": 20, "review": 30, "correct": 45, "total": 50, "ms": 900000 }
```

- key 用本地日历日期，不用 UTC，避免时区/夏令时错日。
- 最多保留 400 天；超出按日期删最旧。
- `ms` 是学习时长，单位毫秒。

### 连续天数 `state.streak`

```json
{ "last": "2026-12-10", "count": 5 }
```

- `last` 是最后学习日期；`count` 是连续天数。
- 用“昨天”的日历 key 判断，不用减 24 小时。

### 收藏例句 `state.sentences`

key 通常是 `wordId|index`，也可以是自定义 key。

```json
{ "fr": "...", "en": "...", "wordId": "pomme", "src": "...", "at": 1730000000000 }
```

最多 5,000 条；每条 `fr/en` 最多 600 字符。

### 自定义词书 `state.customBooks`

最多 100 本，每本最多 20,000 词。每词保留 `fr/en/article/gender/plural/ipa/pos/frDef/examples/conjugation/generated`。导入词表时由 `store.enrich` 补齐可推导字段。

### 当前会话 `state.session`

学习/复习/拼写/题型的会话快照。用于刷新后 Resume：

- 学习/复习：`mode/kind/queue/total/history/prevId/readonly/revealed/pending/shownAt/attempts/counted/groupDone/finished/retired/startedAt/q/draft/grammar/gpos/grammarCorrect/grammarTotal`
- 拼写/听写：`mode/queue/pos/total/solved/solvedCount/misses/missTotal/done/verdict/hint/draft/owner/resume/startedAt`
- 题型：`mode/queue/pos/verdict/correct/total/startedAt/q/done`

注意：`session` 在 `sanitizeState` 里**原样保留**，不逐字段清洗；恢复时 `session.resume()` 会 `dropMissing()`、`pruneQueue()` 并重建当前题。如果未来改题型 schema，必须同时处理旧 session 的兼容或丢弃策略。

## 五、设置（`state.settings`）

设置由 `SETTINGS_SCHEMA` 统一声明、统一夹取；新增设置必须加 schema，导入/加载才会清洗。

| key | 默认 | 范围/取值 |
|---|---|---|
| `dailyNew` | 20 | 1–200 |
| `dailyReviewCap` | 0 | 0–500，0 为不限 |
| `groupSize` | 20 | 5–50 |
| `listenItem` | false | 听音选义 |
| `displayMode` | rich | rich/simple |
| `reviewModes` | mixed | mixed/meaning/reverse/listen |
| `firstReviewDays` | 1 | 1–7 |
| `spellAfterGroup` | true | 组末拼写 |
| `spellScope` | all | all/wrong |
| `spellAfterAnswer` | false | 答题后拼写 |
| `spellWithArticle` | true | 拼写是否带冠词 |
| `strictAccent` | true | 严格重音 |
| `autoSpeak` | true | 自动发音 |
| `ttsRate` | 0.9 | 0.5–1.5 |
| `ttsVoice` | "" | 系统语音名 |
| `showFalseFriends` | true | 假朋友提示 |
| `showExampleTrans` | true | 例句译文 |
| `pullLookup` | true | 答题后下拉查词 |
| `theme` | light | light/dark/black/auto |
| `sleepTimer` | 0 | 0–180 分钟 |

## 六、存储生命周期

### 加载

1. 读 `lexisfr.state.v2`；没有则尝试 `lexisfr.state.v1`。
2. `JSON.parse` 后走 `sanitizeState()`：字段夹取、枚举校验、数组截断、字符串截断。
3. 建立词索引（静态词 + 自定义词），生成词书单元。
4. 如果 localStorage 不可用，进入内存兜底；`storageOK=false`，设置页会提示“不会保存”。

### 保存

- 每次状态变化由调用方 `store.save()`；JSON 序列化后写回同一个 key。
- 写失败（配额/隐私模式）会 toast 提示导出备份；内存状态仍在，但刷新会丢。
- 只用 `sizeBytes()` 估算 JSON 字符数，设置页显示 KB；浏览器上限通常约 5 MB。

### 重置

设置 → Erase everything：清空状态、当前会话、主题回到默认；不可撤销。

## 七、备份/恢复（用户唯一的数据出口）

### 导出

`Me → Export backup`：

1. `store.exportJSON()` 把 `lastBackup` 设为当前时间，返回 JSON 字符串。
2. UI 生成 `lexis-fr-backup-YYYY-MM-DD.json` 下载。
3. 下载后再 `store.save()`，把 `lastBackup` 写回本地。

建议：

- 更新 App、清理浏览器数据、换手机前先导出。
- 文件放 iCloud Drive / 自己的云盘，不要只留在下载目录。
- 不要手改 JSON；字段写错会被清洗或拒绝。

### 导入

`Me → Import backup`：

1. 选 JSON 文件，确认“整体替换”。
2. `importJSON` 校验：合法 JSON、是对象、含 `words` 对象；否则报错。
3. `sanitizeState` 清洗；`buildIndex`；写 localStorage。
4. 写失败（配额）会回滚到导入前状态，并报错。
5. 成功后清当前会话、应用主题、回首页。

**导入是覆盖，不是合并。** 没有冲突解决、没有增量。多设备只能“导出 A → 导入 B”，不能同时改。

### 备份里有什么/没有什么

有：设置、词记录、每日统计、连续天数、收藏例句、自定义词书、当前会话、最后备份时间。

没有：静态词库本身（随 App 发布）、PWA 缓存、语音文件、设备信息、账号信息。

## 八、现在没有后端：这意味着什么

- **没有账号**：换浏览器/换设备就是另一份进度。
- **没有云同步**：Mac 和手机不互通；只能 JSON 搬家。
- **没有服务端数据**：进度不上传；GitHub Pages 只记录常规静态访问日志，应用本身没有埋点。
- **没有多端冲突**：因为只有一份本地状态；导入即覆盖。
- **清理 Safari 网站数据 / 删除主屏幕 Web App**：localStorage 可能被清空；不同 iOS 版本对“删除主屏幕图标”是否连带清数据并不完全一致，**删除前先导出备份**。
- **隐私**：词库和例句是公开静态资源；个人笔记/进度只在本机。发音用系统 TTS，不上传音频。

## 九、如果以后要加后端（现在不要做）

最小可行形态：

1. **只同步备份 JSON**，不拆表：`user_id`, `schema_version`, `revision`, `payload`, `updated_at`。
2. 登录用 Sign in with Apple；不做密码。
3. 客户端仍以 localStorage 为主，后台异步上传；冲突先做“最后写入胜出 + revision 检测”，不要一上来做 CRDT。
4. 迁移：`v:2 → v:3` 写显式迁移函数；旧备份必须还能导入。
5. 服务端建议 Cloudflare Workers + D1 / Supabase；不要自建服务器。
6. 隐私：默认不同步笔记？至少给开关；导出/删除账号要能带走/清空数据。
7. 测试：离线、并发修改、配额、旧 schema、导入回滚。

在这些确定之前，**保持无后端**是正确选择。

## 十、下一位 agent 的接手清单

1. 读 `ARCHITECTURE.md` 和 `output/01–11` 文档；先理解产品口径，再改代码。
2. 跑 `node tests/logic.test.js`（当前 347 项）；先保证全绿。
3. 本地起服务验证，**每次换端口**，避免 Service Worker 缓存误导。
4. 改完资源后同步更新 `index.html` 与 `sw.js` 的 `?v=BUILD`，并在 Me 页确认 Build。
5. 不要改词条 `id`；扩词可以，改 id 会断进度。
6. 改计数/调度前，先写清楚口径（当前卡不算完成、标熟算本组完成、拼写分母固定）。
7. 新设置必须进 `SETTINGS_SCHEMA`；新状态字段必须进 `sanitizeState`。
8. 新题型必须能被 `session` 持久化/恢复，或明确丢弃旧 session。
9. iOS 变更必须在真机看键盘、安全区、PWA 更新；桌面浏览器测不出来。
10. 提交前：测试、浏览器验证、Build 号、文档同步；然后 `git push`，等 Pages 重建。

## 十一、为什么这套东西看起来“干净”

不是天赋，是约束和减法：

1. **先定不做什么。** 不做账号、云同步、真题、原声、跟读、搭配库、屏幕时间；每砍一个，状态空间就小一圈。
2. **一个主循环。** 首页只有一个背词模块；题型藏在轮次里；不做练习卡片网格。
3. **单一事实来源。** 调度只在 scheduler，会话只在 session，存储只在 store；UI 只读。
4. **计数先定义再实现。** “本组进度 / 今日学习 / 拼写错次 / 连答”是四个概念，混在一起就出 9/20、1/20 这种截图。
5. **数据要能被测试。** 语法题答案必须在选项里、变位表不能有空格，这些用测试查，不靠眼睛。
6. **缓存当一等公民。** 每次发布换 `?v=`，SW 网络优先，Me 页显示 Build；否则“没更新”会伪装成 bug。
7. **移动端最后 10% 最费时间。** 16px 输入、visualViewport、安全区、PWA 更新，桌面全测不出来。
8. **小步交付。** 一次只改一个闭环；先能背，再词典，再语法题，再下拉；每步都测试、发布、真机用。
9. **把失败写下来。** 为什么否掉 parking、硬上限、题型网格、全手机锁；下次不再重复讨论。
10. **交接文档是代码的一部分。** 状态 schema、备份格式、Build 号、已知限制，写清楚，下一个人不用重新推理。

## 十二、当前已知限制（不要误当 bug）

- 例句翻译覆盖 600/2000；其余只有法语。
- 例句多为法语维基词典文学引文，偏旧。
- 词库是 2000 条 A1–A2，不是完整词典。
- CEFR 按词频推断，不是官方分级。
- 没有账号/云同步；进度按浏览器。
- iOS PWA 更新要彻底关闭再开两次。
- 内嵌浏览器没有可见视口，像素级布局靠真机。
- 屏幕时间限制未实现；调研见 `output/10-屏幕时间限制调研.md`，需要原生 App + Family Controls entitlement，PWA 做不到。

## 十三、关键文件

```
output/app/
├── js/store.js          # 状态、schema、清洗、导入导出、存储
├── js/session.js        # 会话与持久化
├── js/scheduler.js      # 调度与判定
├── data/words.js        # 内容主数据（id 是进度主键）
├── data/grammar.js
├── data/pairs.js
└── sw.js                # 版本化缓存

output/
├── 01-REA功能取证.md
├── 02-法语适配设计.md
├── 03-数据源与许可.md
├── 04-界面与交互取证.md
├── 05-完整性审计.md
├── 06-词典方案.md
├── 07-状态与部署.md
├── 08-下滑查词设计.md
├── 09-技术栈与开发经验.md
├── 10-屏幕时间限制调研.md
└── 11-数据归档与交接.md   ← 本文
```
