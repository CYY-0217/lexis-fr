# 10 · 屏幕使用时间限制：可行性调研

> 调研日期：2026-12-10
> 结论先行：**纯网页/PWA 做不到；iOS 原生 App 借助 Family Controls 可以做到“屏蔽选定的 App / 类别 / 网站，背完再解锁”，但不能真正锁死整台手机。**
> 本文只做调研与交接设计，没有改产品代码。

## 零、多邻国 Focus Mode 的实际形态（2026）

多邻国在 2026 年 5 月公布并开始测试 **Focus Mode**，形态和你描述的一致：

- **iOS 优先、opt-in 实验**；用户主动开启，不是默认功能。
- 开启时授予 **Screen Time 权限**，然后**自己选择要屏蔽的 App**（任意数量）。
- 设定每日目标：**1、2 或 3 节课**。
- 在完成目标之前，选中的 App 被系统 shield 挡住；**只影响你选中的 App，不是整台手机的屏幕时间限制**。
- 可以 **take a break**（临时解除）、随时改设置或关闭。
- 技术上是 Apple 的 **Screen Time API**（Family Controls + ManagedSettings），不是 Duolingo 自己发明的锁机权限。
- 目前公开信息以 **iOS** 为主；Android 是否支持未确认。

所以它本质上是：**“选定 App 黑名单 + 每日学习目标 + 完成后解锁”**，不是“背不完就变砖”。这也正是 Lexis 可以复刻的形态。

## 一、先说结论

| 问题 | 答案 |
|---|---|
| PWA 能不能阻止我玩手机？ | **不能。** 网页没有任何权限屏蔽其他 App、系统设置或主屏幕。 |
| 原生 iOS App 能不能？ | **能屏蔽选定的 App、App 类别、网站**，通过 Apple 的 Screen Time API（Family Controls / ManagedSettings / DeviceActivity）。 |
| 能不能“背完单词前完全不能用手机”？ | **不能字面做到。** 电话、设置、紧急功能必须保留；机主本人也能在系统设置里关掉限制、删 App。 |
| 能不能做到“背完前打不开 Instagram/TikTok/游戏/浏览器”？ | **可以。** 多邻国 Focus Mode 已经证明了这条路；我们也走同一套 API。 |
| 需要什么门槛？ | **Family Controls entitlement**，需要 Apple 审核批准；个人使用也要付费开发者账号（$99/年），通过 Xcode/TestFlight 安装。 |
| 工作量 | 原型 **3–6 天**；等 entitlement 的时间不确定；上架审核另算。 |

一句话：**能做到“锁住让你分心的 App”，做不到“锁住整台 iPhone”。多邻国 Focus Mode 就是这个形态，不是都市传说。**

## 二、Apple 允许什么

Apple 的 Screen Time API 分三块：

1. **Family Controls**
   - 请求用户授权（个人设备由机主生物识别确认；儿童由家长批准）。
   - 提供系统选择器 `FamilyActivityPicker`，让用户选择要限制的 App、类别、网站；App 拿到的是不透明 token，不暴露具体 App 名。
   - 必须添加 `com.apple.developer.family-controls` entitlement，并向 Apple 申请分发权限。

2. **ManagedSettings**
   - `ShieldSettings.applications`：屏蔽指定 App。
   - `ShieldSettings.applicationCategories`：按类别屏蔽；支持 `.all(except:)`、`.specific(_:except:)`。
   - `ShieldSettings.webDomains` / `webDomainCategories`：屏蔽网站/网站类别。
   - 屏蔽表现是系统 shield（带“限制”提示），不是把 App 卸载。

3. **DeviceActivity**
   - `DeviceActivityMonitor` 可以在计划开始/结束、使用时长达到阈值时执行代码。
   - 典型用法：到点自动加 shield；完成目标后由主 App 清除 shield；一段时间后重新加上。

这套 API 的设计用途是**家长控制/数字健康**，不是“设备锁”。Apple 的审核和 entitlement 都围绕这个用途。

## 三、明确做不到的部分

- **不能锁死整台手机**：系统电话、设置、紧急呼叫必须可用；Apple 不会给普通 App “变砖”权限。
- **不能阻止机主自己解除**：个人授权后，机主仍可在“设置 → 屏幕使用时间”里关闭限制、删除 App。要做到防篡改，需要：
  - 把 Screen Time 密码交给别人保管；或
  - 使用受监督设备 + MDM（会抹掉手机，复杂且有风险）。
- **不能靠 PWA / Web Clip / 快捷指令实现**：
  - 快捷指令可以定时打开 App、切换专注模式，但不能按“今天背了多少词”去屏蔽其他 App。
  - 专注模式只静音通知，不阻止打开 App。
  - VPN/DNS 只能挡网站，挡不住原生 App，且 iOS 上网络扩展有额外限制。
- **不能保证所有系统 App 都能被 shield**：Phone、Messages、Settings 等核心 App 通常不在可屏蔽范围，或者必须保留为例外。
- **不能绕过 App Store/entitlement**：没有 Family Controls entitlement，代码根本调不动这些 API。

## 四、三种可选方案

### 方案 A：原生伴生 App + Family Controls（推荐；复刻多邻国 Focus Mode）

**形态**：SwiftUI 壳 + `WKWebView` 加载现有 Lexis；原生层负责 Screen Time 授权、选择要屏蔽的 App、加/解 shield。学习目标仍由现有 web 逻辑计算，通过 JS bridge 告诉原生“今天完成了”。

这和 Duolingo Focus Mode 是同一套机制：**你自己选 App，设每日目标（1/2/3 组或 N 个词），完成前 shield，完成后解除，可 take a break。**

**流程**：

1. 首次打开：请求 Family Controls 授权（机主 Face ID 确认）。
2. 用户选择要屏蔽的 App/类别/网站（例如社交、视频、游戏、Safari），**不选 Lexis**。
3. 设定规则：每天必须完成 N 个新词 / M 个复习，才解锁；或“完成 20 分钟后解锁 30 分钟，之后重新锁”。
4. 未完成时：这些 App 显示系统 shield；点开会被挡住。
5. 完成目标：WebView 通过 JS bridge 通知原生，原生清除 shield；到下一个时间点/次日重新加回。
6. 例外：Phone、Messages、Maps、Health、相机等保持可用；紧急呼叫永远可用。

**优点**：体验最接近“背完才能玩”；系统级 shield，不是提醒。
**缺点**：需要 entitlement、付费账号、Xcode/TestFlight；无法防机主自己关；审核不确定。
**工作量**：原型 3–6 天；entitlement 申请与审核时间另计。

### 方案 B：系统 Screen Time 手动配置（零代码，立刻可用）

1. 设置 → 屏幕使用时间 → App 限制：把社交/娱乐/游戏/浏览器设一个很短的限额。
2. 把 Lexis 加入“始终允许”。
3. 让家人/朋友设置 Screen Time 密码，不告诉你。
4. 限制是**全天生效**的，不是“背完才解锁”；你只能在限额内使用那些 App。

**优点**：今天就能用，零开发，防篡改较强（密码在别人手里）。
**缺点**：不跟学习进度联动；要么一直锁，要么一直放开；改规则要求人。
**适合**：先验证“我真的需要系统级限制吗”，再决定要不要做原生。

### 方案 C：受监督设备 + MDM（不推荐）

用 Apple Configurator 抹掉手机、进入 supervised 模式，再挂 MDM 策略，按学习进度下发/撤销限制。

**优点**：最强制，机主很难绕过。
**缺点**：抹机、复杂、风险高；个人日常手机不建议。
**适合**：极端自控需求，或专门一台“学习机”。

## 五、推荐的产品规则（如果做 A）

| 状态 | 行为 |
|---|---|
| 当天目标未完成 | 选定 App/类别/网站被 shield；Lexis 可正常打开 |
| 正在学习 | 不加新限制；完成后立即解锁 |
| 当天目标完成 | 解除 shield，直到次日重置或“赚到的时长”用完 |
| 免打扰例外 | Phone、Messages、Maps、Health、相机、紧急呼叫 |
| 用户手动关闭 Screen Time | App 无法阻止；只能提示“限制已关闭” |
| 卸载 App | 限制可能保留也可能消失，取决于 shield 来源；不能当作防卸载 |

可选“赚时间”模式：完成 20 个词 → 解锁 30 分钟；时间到自动重新 shield。比“全天解锁”更接近多邻国的游戏化，但实现更复杂。

## 六、技术实现要点（交接给下一轮）

- **工程**：Xcode 项目，主 App + `DeviceActivityMonitor` extension + `ShieldConfiguration`/`ShieldAction` extension（按需）。
- **授权**：`AuthorizationCenter.shared.requestAuthorization(for: .individual)`；个人设备由机主确认。
- **选择器**：`FamilyActivityPicker(selection: $selection)`；只让用户选要屏蔽的内容，**不要选 Lexis**。
- **加锁**：`ManagedSettingsStore().shield.applications = selection.applicationTokens`；类别用 `.specific(...)` 或 `.all(except:)`；网站同理。
- **解锁**：把对应 shield 字段设为 `nil` / `.none`。
- **目标同步**：WKWebView 注入 JS bridge；Lexis 完成当日目标时 `postMessage` 给原生；原生写 App Group/UserDefaults。
- **定时**：`DeviceActivityMonitor` 在次日开始/指定时间重新加 shield；或在 App 启动/后台回来时检查目标。
- **数据**：现有 PWA 的 localStorage 在 WKWebView 里是独立的；要么继续用 WebView 内的学习数据，只把“今日完成”同步给原生，要么把进度迁到原生存储。建议前者，改动最小。
- **离线**：把 `output/app` 打包进 App，或加载线上地址；打包更稳，但更新要发版。

## 七、门槛与成本

| 项目 | 说明 |
|---|---|
| Apple Developer Program | $99/年；个人免费账号通常拿不到 Family Controls entitlement |
| Family Controls entitlement | 向 Apple 申请，说明用途（数字健康/家长控制）；审核时间不确定，可能被拒 |
| 安装方式 | Xcode 真机 / TestFlight（90 天需重装）/ App Store |
| App Store 审核 | 需要证明用途合规；“锁死所有 App”这类描述容易被拒 |
| 维护 | iOS 大版本可能改 Screen Time 行为；需要跟着测 |

## 八、我的建议

1. **先做方案 B 一周**：手动 App 限制 + 家人保管密码 + Lexis 始终允许。先验证“限制真的能帮我”，再投入原生开发。
2. 如果验证有效，**做方案 A 的窄版**：只屏蔽你点名的 5–10 个 App/类别，不做“全手机锁”，不做防卸载，不做 MDM。
3. 把“完成目标”定义得简单，并对齐多邻国的“1/2/3 节课”：Lexis 里 **1 节 = 1 组（20 词）或 1 次复习会话**；每日目标设 1/2/3 节。不要用“清空所有到期复习”当目标，复习多的时候会永远解锁不了。
4. 设计上永远保留电话/信息/地图/健康/紧急功能；不要试图做“变砖”式限制，Apple 也不会允许。

## 九、给下一轮接手的人

- 现有 PWA 不需要重写；原生壳 + WebView + JS bridge 即可。
- 先申请 entitlement，再写代码；没有 entitlement，Family Controls 相关代码无法真机运行。
- 原型顺序：授权 → 选择器 → 手动加/解 shield → 接学习完成事件 → 定时重锁。
- 先用 TestFlight 自用，不要一开始就冲 App Store。
- 需要产品决策：屏蔽哪些 App/类别；完成目标是什么；解锁是“当天剩余时间”还是“赚 30 分钟”；例外清单。

## 十、参考

- Apple Family Controls: <https://developer.apple.com/documentation/familycontrols>
- Family Controls entitlement: <https://developer.apple.com/documentation/familycontrols/requesting-the-family-controls-entitlement>
- ManagedSettings ShieldSettings: <https://developer.apple.com/documentation/managedsettings/shieldsettings>
- ShieldSettings.ActivityCategoryPolicy（含 `.all(except:)`）: <https://developer.apple.com/documentation/managedsettings/shieldsettings/activitycategorypolicy>
- DeviceActivity: <https://developer.apple.com/documentation/deviceactivity>
- Apple Screen Time 使用说明: <https://support.apple.com/en-us/108416>
- Duolingo Focus Mode（官方 LinkedIn 公告）: <https://www.linkedin.com/posts/duolingo_a-new-feature-weve-been-working-on-is-coming-activity-7449441011409489923-qUrh>
- Duolingo Focus Mode（iOS opt-in 实验说明）: <https://www.reddit.com/r/duolingo/comments/1r0od5f/focus_mode_on_ios_help_us_with_an_optin_experiment/>
- Duolingo Focus Mode（媒体报道）: <https://www.tubefilter.com/2026/05/20/duolingo-focus-mode-screen-time-cap-limit/>
