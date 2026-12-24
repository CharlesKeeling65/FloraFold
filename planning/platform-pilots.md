# FloraFold 在内容平台的互动体验调研

核对日期为 2026-12-24。本文依据可公开阅读的官方页面整理。各平台后台的实际资格、类目、权限、当前收费和审核结果尚未登录验证，最终以提交时的后台与平台审核为准。本轮只做调研与本机拆包预检，未申请权限、上传作品、创建账号或购买服务。

## 建议顺序

先准备 B 站 Toy 的插花体验，再制作小红书小工具的轻量离线版本。两者均通过内容带用户直接进入互动，比先建设商业交易系统更适合观察真实用户是否愿意摆花、拍摄和分享。抖音先比较内容端对插花视频的反馈，同时单独评估小游戏运行时和商品交易接入。

| 路线 | 优先级 | 第一版建议 | 暂未确认 |
|---|---:|---|---|
| [B 站 Toy](https://www.bilibili.com/toy/publish) | 高 | 复用现有 Three.js、插花、旋转和摄影，拆分入口文件，完成站内权限适配 | 账号权限、具体 SDK、花礼输入和 CloudBase 域名接入是否获准 |
| [小红书小工具](https://miniapp-sandbox.xiaohongshu.com/minitool/guide) | 高 | 制作独立轻量版，有限花材、短流程创作和保存成片，笔记挂载入口 | 账号可见入口、压缩后实际 ZIP、具体终端兼容和审核 |
| [抖音小游戏](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/guide/minigame/develop/) | 中 | 先做独立移植可行性验证，再决定是否制作试玩版 | 现有 WebGL 适配方案、游戏类资质和分发入口 |
| 抖音小店与小程序 | 后续 | 商业化阶段再考虑花店服务与交易 | 所选类目的准入、店铺与小程序交易条件 |

这四条并非同一个运行环境。用户说的 Bilibili Toy 是 B 站网页互动内容平台，和 [bilibili 小游戏](https://miniapp.bilibili.com/small-game-doc/open/sidebar/)是不同产品。小红书也同时有小工具、小程序和小组件，权限与入驻条件不能互换。抖音小店是交易平台，不能据此推断能直接上传运行 HTML 游戏。

## 一、B 站 Toy

B 站 [Toy 官方介绍](https://www.bilibili.com/toy/intro)将其定义为站内打开的网页互动内容，涵盖小游戏、工具、测试和互动故事，支持视频、动态和评论场景。官方 [开发者 FAQ，更新至 2026-12-01](https://www.bilibili.com/opus/1241171666570051585)列出了以下细则。

- 发布权限需申请。入口为[官方发布页](https://www.bilibili.com/toy/publish)，有权限后从创作中心进入。能否申请成功取决于账号与平台审核，不能假定已获得。
- 上传 ZIP 的根目录需要 `index.html`，只发布白名单内后缀。总文件包通常上限为 50 MB，更大需在创作者设置申请。`index.html` 单独限制 1 MB。白名单和管理员设置以当时后台文档为准。
- FAQ 明确 Three.js、Canvas 2D 和 Unity 等可用。运行成功仍需在 B 站 iOS、Android 容器实测 WebGL、贴图、触控、保存和内存。
- 提交内容须审核。FAQ 提供「链接访问」和「密码访问」用于先期测试，仍是在正式环境发布，并非完全离线沙箱。公开发布和更新同样接受审核。
- 官方列举云存档、二维码/保存图片页、摄像头等 SDK 能力，具体接口文档需有权限的账号查看，且个别能力需申请。单用户云存档不能当作跨用户花礼链接的共享数据库。
- FAQ 把用户自由上传文字、图片和画板等列为需要权限审核的 UGC 安全边界。FAQ 不同条目对自由输入存在一般要求与严格禁止的表述，不能把旧条目理解为无条件允许。插花行为、用户输入祝福、生成图与传图分别如何归类，要按实际交互向平台确认。不要以为前端生成就自动获得授权。
- FAQ 允许引用外部资源，但要求调用自有 API 先开通权限。它禁止跳转站外、第三方平台登录或跳转，明确禁止微信、支付宝等第三方收款码，且不支持 iframe 外链网页。CloudBase 请求须申请与审核，非收款用途的微信花礼二维码应由平台确认，不能据收款码条款直接推断全部二维码都被禁止。

### Toy 0.7.0 本地候选包

已实现独立的 `npm run build:toy`。首屏展示绣球，加载同一份 Web 花材中的目录、通用花材及绣球花束。其他两束按需加载，从空瓶开始时备齐全部花材。19 个文件只用 HTML、CSS、JS、JPG，ZIP 约 30.5 MB，解压约 40.3 MB，初次打开所需文件合计约 14.3 MB，入口 3.2 kB。以上为十进制文件体积，不代表实际流量或真机加载时间。上传请用 [Toy 指南](toy-publish.md) 中的包。下节早期预检仅用于历史对照。

### 对现有代码的影响

2026-12-24 的大小检查只对应当时的构建，源码变化后数值会改变。运行 `node tools/platform-size.mjs` 可读取当前构建，重新测量并生成 `dist/platform-size/size-estimate.json`。它使用项目已有的 Three.js 附带 fflate 生成本地估算 ZIP，无需联网或安装新依赖。

该次 Web 构建的入口为 1,152,701 字节，超过 1 MB。预检只提取工作室启动脚本，保留花卡播放器和样式的内嵌方式。入口降至 388,395 字节。另有主脚本 764,396 字节、花材 39,367,230 字节和经典版页面 648,880 字节。四个文件合计 41,168,901 字节，ZIP 30,819,157 字节，约 29.4 MiB。fflate 往返解压逐文件校验及 Python zipfile 完整性校验通过。与 50 MB 比较，压缩前后都有余量。

这是本地预检包，缺少平台 SDK、输入与联网权限适配，不能直接提交。原始单页不适合作为 Toy 入口。保留拆分构建，在本机核查 WebGL、拖动、追焦、导出和旧版入口。再用后台文件白名单与站内审核确认实际计量、API 和发布条件。国内不同网络下 39 MB 花材的首屏耗时是另一项独立风险，建议先按花束拆分加载。

```sh
npm run build
node tools/platform-size.mjs
node tools/studio-check.cjs --split
```

浏览器脚本需要本机 Playwright 和可用的 Chrome。实测分离版从解压目录启动。在桌面 Chrome 中，三束花成片、保存重开、曝光、配方、追焦、异常文件与经典版跳转均通过，独立离线文件另做了窄屏回归。平台真机测试必须独立于 Chrome 结果记录。

第一轮建议用三束原作、有限花材、瓶插/手捧切换、相机和导图验证。用户昵称、自定义文字、花礼寄语及发信入口暂按官方能力清单逐项确认与申请。保存图片可调查官方 SDK 并真机验证。实时花信如不能获准，可保留为 Web 版本功能，先观察站内插花与成片兴趣。不要把访问量高当作保证通过，也不预设平台收费为零。

## 二、小红书小工具

[小工具开发者文档](https://miniapp-sandbox.xiaohongshu.com/minitool/guide)和[官方内测入口说明](https://fe-video-qc.xhscdn.com/fe-platform-file/104101b8322bpulog7u06f48k3g2740000000016rhrpc6)介绍，创作者在电脑端创作服务平台进入 Builder Hub、小工具，上传本地 H5 ZIP，经审核后可在手机发布笔记时挂载。小工具与小红书小程序是不同入口。是否需要额外创作者权限和用户的账号能否进入，需在其账号后台确认。

[开始使用](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/getting-started)要求 ZIP 根目录含 `index.html`，脚本、样式和资源放在包内并使用相对路径。[性能预算](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/performance-budget)将最终 ZIP 上传预检限额写为 10 MiB，并建议性能目标不超过 2 MiB。与 Toy 的 50 MB 不是同一条规则。本轮估算 ZIP 约 29.2 MiB，超过 10 MiB 的预检门槛，需重新筛选并制作缩小资产。以最终正确适配、可运行的 ZIP 检测为准。

[能力清单](https://miniapp-sandbox.xiaohongshu.com/minitool/doc)标注最后更新 2026-12-16。该容器为受限离线 H5，Android 10+、iOS 18.4+，Android 交付须满足 ES2017 和 Chrome/WebView 61 基线。该系统门槛不保证 WebGL2。官方要求上传前从当前上传页取得完整改写口令，使用该次指定的官方 Skill 完成校验和打包。不能拿旧口令当作本次上传材料。

FloraFold 需要处理七项差异。

1. [资源规则](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/capability-resource-loading)要求外置包内经典脚本，禁止内联脚本、`eval`、WASM 和外域资源。当前工作室入口包含内嵌脚本，需要专用构建。
2. 页面不能直接连接外部服务，因此现有 CloudBase 花信收发、远端资源与常规网页请求无法直接照搬。平台管理的资源分发和 JS API 是独立能力，不能等同任意联网。
3. [WebGL 规则](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/webgl-boundaries)允许纯 WebGL 与包内纹理，但不支持依赖 WASM 的 Draco/Basis 等解码，必须对 WebGL2 做能力检测和降级。实际渲染效果以真机为准。
4. [Worker 规则](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/capability-worker)要求客户端 9.53+、包内 classic Worker，单页面最多一个。当前光照使用 Blob Worker，应制作外置 Worker 与不可用时的降级，不可直接假设两者等价。
5. 常规 `a[download]` 和 Blob 下载不可用。按[平台 API](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-list)适配主动触发的保存相册与发笔记，并处理拒绝授权、客户端版本与失败回调。
6. 文件选择器目前仅选择图片或视频，已有 `.flower.json` 通用导入流程不能假设照搬。平台云存储是「用户 × 小工具」隔离的个人数据，不等于跨用户花礼共享链接。[来源](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/platform-api-cloud-storage)
7. 官方要求同一 ZIP 进行 Android 真机图形测试，检查冷启动、拖动、切后台、资源释放和 WebGL 丢失恢复。[来源](https://miniapp-sandbox.xiaohongshu.com/minitool/guide/docs/webgl-boundaries)

第一版建议以一束精简的绣球作品和少量可组合花材做「一分钟插花并保存成片」。首屏直接进入画布，不默认载入全部 39 MB 花材。用户自行选择输出照片，再调用平台的存相册或发笔记入口，清楚提示授权。先验证渲染、交互与导图，再考虑更多花束和花礼。未经平台确认前，站内内容不要承诺外链、微信二维码或 CloudBase 跨设备花信可用。

[小红书小程序认证规范](https://miniapp.xiaohongshu.com/doc/DC356986)针对的是另一条小程序开放平台路线，所列主体为企业、个体工商户等。不能把这份要求直接套到小工具个人创作者。小程序另有[服务协议](https://miniapp.xiaohongshu.com/doc/DC638403)与平台审核，涉及商业交易时另行核对。小程序文档禁止站外导流，不能因此推断小工具全部场景的具体政策相同。

## 三、抖音小游戏与小店

[抖音小游戏开发流程](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/guide/minigame/develop/)要求使用开发者工具、配置 AppID。无引擎项目也需按小游戏工程结构提供 `project.config.json` 和 `game.json`。工具支持真机扫码预览、上传测试通道及后台提交审核。说明它是独立小游戏运行环境，不能直接把 Toy 或小红书的 ZIP 当成上线格式。

[小游戏代码包说明](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/basic-function/subpackages/introduction)列出的普通小游戏默认上限为 20 MB，分包时主包不超过 4 MB，具体最新限制以链接中的体积说明与后台为准。本轮估算 ZIP 已超过 20 MB，且不是抖音小游戏格式，需筛选、分包并按平台方案优化资源。Three.js 与实际小程序 Canvas/WebGL 的兼容、图片输出和 Worker 支持尚需接入与真机验证，不能根据一般 H5 浏览器体验推断通过。

[小游戏审核规范](https://partner.open-douyin.com/docs/resource/zh-CN/mini-game/operation1/norms/standard/)列出了个人开发者身份材料和企业营业执照等要求。具体应用类别可能另需资质，版号、备案、个人主体是否适合 FloraFold 的最终分类应在选定真实类目后向官方核实，不能仅凭一般身份材料推断可以上线。

[抖音商城管理规范](https://school.jinritemai.com/doudian/web/articlev0/aHRK3WaAk7AN?from=doudian&from_school=1&should_full_screen=1&should_hide_bottom_nav=1)将小店界定为电商交易服务平台。[小程序交易规范](https://developer.open-douyin.com/docs/resource/zh-CN/mini-app/operation/management/specification/trade)另行规定交易类目准入与支付能力。未来如连接现实花店、定制花束或购买服务，应先确定商品、履约方式和经营主体，再核对抖音小程序、店铺及交易规则。是否能把某小游戏嵌入或挂载到具体小店入口，公开资料尚未证实，需向平台确认。

## 四、首轮真实用户试用

招募 5–10 位自愿参与者，尽量覆盖有无插花经验、iPhone 与 Android，以及不同网络。事先说明当前为测试版、可能出现卡顿，允许中途退出。站内来源与邀请方式应符合该平台规则。每次测试由用户本人操作，优先在实际容器中使用获准的测试入口，收集设备、系统和 App 版本以及用户主动反馈。未获发布权限时先进行本地或已授权 Web 版本的观察，不把它计作平台内测试。

每位参与者按以下顺序试用。

1. 从试用入口打开作品，观察首屏是否可用，等待时可以清楚看到加载状态。
2. 从空白开始加入至少三枝花，移动一枝并更换包装，检查是否理解选中与调整方式。
3. 选择一束示例，把一枝花移开，再尝试拍摄、保存图片。如果对应平台能力未获准或不可用，记录为未验证，不能引导绕过平台限制。
4. 请参与者用自己的话说出觉得好用、困惑和愿意再次使用的地方。问是否会把成片用于分享。

在获得用户知情同意且平台允许的前提下，以聚合方式记录入口曝光、打开成功、首屏可操作时间、首次放花、三枝完成、摄影、保存结果，以及设备和报错。每人一条匿名测试记录，避免姓名、账号标识、照片、寄语和其他敏感信息。未经允许不录屏、不上传作品。小样本只能用于发现问题和观察转化路径，不能推断市场规模或推广效果。对看板中不可直接获取的数据标注「未采集」，先确认平台允许的统计方式与数据保存期限。

## 五、分阶段试用与决策

1. **准备体验素材。** 选择三束已有作品，录制手机实际操作，明确用户 1 分钟内能完成的任务。各平台复用设计与工程协议，单独构建并保留不同运行时适配。
2. **Toy 封闭试用。** 用户取得账号发布权限后，在已获许可的能力范围内提交，先用平台支持的链接访问或密码访问测试。记录 ZIP、版本、账号资格、机型、载入、操作、保存与审核意见。
3. **小红书轻量试验。** 在账号可用入口中取得当前官方口令，按其指定技能准备 ZIP，用 Android 和 iOS 实机验证后提交。审核通过后用笔记展示花束并挂载工具。
4. **抖音技术样机。** 先验证 Canvas、WebGL、触控、材质和导图，再决定是否开发可提交的小游戏。小店交易单独评估。
5. **按真实行为判断。** 在有平台许可、遵守隐私要求的情况下记录曝光到打开、首屏成功、首次放花、完成三枝、进入摄影、保存成片和再次使用等漏斗。对不同平台分开统计，同时收集用户在站内主动留下的反馈。开始前先选择观察周期和目标样本，指标作为探索而非预先承诺。

本方案现阶段没有证明任何平台必然免费、必然支持个人主体、一定支持任意外链，也没有在用户账号内确认创作者资格。免费额度、访问量、资质与审核均以实际页面为准。任何用户素材和开放平台密钥需依实际产品能力、用户授权和平台规则处理。
