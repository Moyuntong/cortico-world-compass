# 扩展指南针 · Cortico World Compass

同一份增强索引供独立网页和 Cortico 对话工具使用。运行时从本地快照读取数据，无需 API 密钥。

## 本地运行

需要 Node.js 22.18 及以上。

```sh
npm ci
npm run preview
```

打开 http://127.0.0.1:4173 。`npm run build` 生成可部署到静态 HTTP 服务的 `dist/`。可以通过 `PORT` 改预览端口。

```sh
npm run index              # 首次拉取或使用 6 小时内缓存
npm run index -- --refresh # 强制请求源站，失败时沿用此前缓存
npm run index -- --offline # 仅用已有缓存重建
npm run typecheck
npm test
```

## Cortico

在 Cortico 仓库通过 `pnpm describe:extension <本项目目录>` 与 `pnpm check:extension <本项目目录>` 生成和校验描述。通过 Cortico 的本地扩展安装/开发入口载入该目录，或用 `npm pack` 生成包含数据快照的 npm 安装包。启用 World ID `compass`。工具参数均为 `query`，推荐和对比另可传 `compatibleOnly: false`。

- `compass_recommend` 逐项返回按用途并列的候选和公开证据。
- `compass_compare` 查询同类名称、中文显示名或 npm 包名。
- `compass_check_idea` 检索市场重合证据、返回作者声明的工具名称与描述。

## 数据与规则

`src/indexer/` 读取市场词表、目录和包级自描述，再用 npm 下载 API 和 registry 发布时间补齐近期下载、发版次数与首个正式版日期。请求无需下载扩展 tarball。快照有生成时间和覆盖率。下载缺失时对应热度记 0，数据仍显示为未知。官方 `newDays` 保留为来源元数据，独立橱窗使用 14 天。

`src/compass/` 负责兼容、确定性检索、对比和查重。场景与聚类是可解释的关键词归纳。上下文档位依据可用描述中的常驻提示词字符数和工具数，接入标签需要可引用的声明。系统未声明时展示待核实提示。低下载量与久未更新都不触发负面标记。降权证据来自弃用、官方替代、版本/契约不匹配或可核查反馈。查重展示的是当前快照里的重合证据。

`recommendWithFallback` 提供可注入的异步需求解析器。可接入 LLM 将难以识别的句子拆为查询短语，候选扩展和客观字段仍由本地索引决定。默认网页和 World 使用确定性引擎。

`src/web/` 是使用浏览器 API 的静态界面。`src/world/` 是只读 API v6 World，工具回执包含来源与快照时间。

新品按入窗日期倒序排列。常规货架默认每天轮换，可切换为市场分或包名排序。需求结果按用途并列，用户明确要求轻量时按上下文档位排列。市场分保留下载、认证、口碑和资料完整度构成，供查看和手动排序。

相对特点按当前可见的同用途组统计。数字指有公开文字或工具名线索的候选数，在没有比较证据时标明待核实。网页可展开原文依据，World 对比工具返回相同的计数和原文片段。

浏览器自动识别语种并翻译为中文。优先使用作者的中文简介。桌面 Chrome 内置 Translator 与 Language Detector 按需加载，各语种首次下载可通过页面按钮启动。已收录的译文直接显示，原文随时可展开。评分排序只改变查看顺序，比较范围由当前筛选和同用途分组决定。

## 市场协作

- [扩展作者发布指南](docs/extension-author-guide.md)
- [市场评分复核](docs/market-score-review.md)

## 在 Coo 中安装扩展

在 Coo 设置里打开扩展指南针，选中 World 或模型供应商扩展后点击「安装到 Coo」。确认包名和版本后，Coo 会安装所选版本。安装完成后重启 Coo 进程。

## 发布独立网页

[打开扩展指南针网页版](https://moyuntong.github.io/cortico-world-compass/)

运行 `npm ci` 和 `npm run build`，把 `dist/` 上传到可公开访问的静态 HTTPS 托管。搜索和对比在浏览器执行，共享同一份快照。定期运行 `npm run index -- --refresh`，重新构建并发布以更新市场数据。

扩展卡片的「下载扩展 .tgz」使用 npm registry 提供的当前索引版本地址。此按钮保存安装包。安装可在 Cortico 的扩展市场按包名和版本操作。若静态托管配置 CSP，`connect-src` 需包含 `https://registry.npmjs.org`。

需求结果和同类聚合都可勾选能力条件，显示证据表。缺少公开线索的单元格标为「待核实」。市场分需要完整下载窗口和社区投票，认证独立标示，资料分始终可看。

卡片的「历史版本」按 npm 发布时间列出可用版本，逐版显示 npm 弃用、系统声明及与 Cortico 0.2.19 的契约匹配情况。下载使用该版本独立的 npm 安装包地址。历史数据单独按需读取，静态发布时需保留 `dist/release-history.json`。

详情中的 GitHub 市场讨论来自 Cortico 官方的公开评论快照。静态发布需保留 `dist/discussions.json`。参与讨论或查看较新内容可打开 GitHub 原帖。

## Cortico 内嵌箱庭

安装扩展、在部署里启用 World ID `compass` 后，从 Cortico WebUI 的 World 列表打开「扩展指南针」，进入「指南针箱庭」面板。该面板与独立网页使用同一套界面，打包自带市场目录、历史版本与 GitHub 评论快照，平台选择默认采用 Cortico 运行主机。下载由浏览器保存，安装由 Cortico 市场完成。

## 桌面透明箱庭

在 macOS 上，可以在内嵌面板点击「打开桌面箱庭」，或对 Felix 说「打开扩展指南针」或「打开推荐扩展」，由 `compass_open_overlay` 启动原生窗口。按 Esc 或点「关闭箱庭」关闭。Windows x64 安装包包含原生程序且主机装有 WebView2 Runtime 时，使用透明置顶 WebView2 箱庭。原生启动失败时尝试 Edge 应用模式，然后使用默认浏览器。Linux 使用默认浏览器。Apple Silicon 本地打包可先运行 `npm run build:native`。

### 在 Windows 上构建浮窗

需要 .NET 8 SDK、Node.js 及 WebView2 Runtime。GitHub Actions 的 «Build Windows Compass overlay» 可手动触发，也会随版本标签运行。构建验证实际指南针页面的 READY、首屏数据读取和关闭按钮，并输出 Windows 原生程序和含该程序的 npm 安装包。

```powershell
dotnet publish overlay/win32/CompassOverlay.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:EnableCompressionInSingleFile=true -o publish
Copy-Item publish/compass-overlay-win32.exe overlay/
if (Test-Path publish/WebView2Loader.dll) { Copy-Item publish/WebView2Loader.dll overlay/ }
npm ci
npm run build
node overlay/win32/smoke.mjs overlay/compass-overlay-win32.exe
npm pack
```

## 许可与数据来源

指南针源码使用 MIT 许可证。市场介绍、工具声明、图标和 GitHub 讨论等第三方内容保留原作者权利。页面中的来源链接可追溯到 npm、Cortico 官方市场索引或 GitHub。原生浮窗实现参考同作者的 [Daily Tarot](https://github.com/Moyuntong/cortico-world-daily-tarot)。

Windows x64 原生箱庭目前为实验功能。0.1.18 的 Windows 程序已交叉编译并完成打包检查，桌面浮窗和下载仍待 Windows 真机验收。未能启动原生程序时，指南针依次尝试 Edge 应用窗口和默认浏览器。
