# FloraFold 离线移动工作室

iPhone、iPad 和 Android 共用内置花材、40 组示例、花房、摄影和制卡。首次打开无需连接电脑。使用原生文件选择器导入作品，导出备份后请确认目标位置已经生成文件。专属链接与邮票请使用 [Web 工作室](https://charleskeeling65.github.io/FloraFold/)。作品分别保存在当前 App 或浏览器中。卸载、移除数据或跨设备之前请下载整库文件，另存喜欢的照片。

## 换机时带走成长相册

[Android 0.12.0 签名安装包](https://github.com/CharlesKeeling65/FloraFold/releases/download/v0.12.0/FloraFold-0.12.0-android.apk) · [iOS 0.12.0 通用工程](https://github.com/CharlesKeeling65/FloraFold/releases/tag/ios-v0.12.0) · [直接使用网页](https://charleskeeling65.github.io/FloraFold/?v=0120#works)

1. 老版 Android 请先保留原安装，使用同一来源的签名包覆盖升级。旧版无法导出整库，升级前可另存重要单件工程。若签名冲突，勿卸载或清除数据。Web 主屏幕版请先更新离线资源。
2. 两端都看到「备份与迁移」后，在原设备手动保存作品，从作品库或成长相册打开该入口。导出加密的 `.florafold`，生成后另点保存。保管独立密码和文件，密码无法找回。单件 `.flower.json` 不带历史记录。
3. 把文件传到新设备，选择「从文件恢复」，查看清单和窗台。默认合并，重复文件跳过完全相同的作品。需要更换窗台时勾选「采用备份中的花房布置」。完整还原会移除文件以外的内容，请先备份已有库。
4. 关闭重开，核对创作日、两张历史图、心情、收藏、花位、窗景和光线。再从一张旧图另存一束，确认原作仍能继续修改。保留原库直到核验完成。文件上限 128 MiB，后台自动草稿、花信、邮票、独立成片不迁移。

## iPhone 和 iPad

普通用户在 Safari 打开[我的花房](https://charleskeeling65.github.io/FloraFold/?v=0120#room)，从[分享菜单添加到主屏幕](https://support.apple.com/zh-cn/guide/iphone/iph42ab2f3a7/ios)。从图标重新打开，到花房底部「安装与离线使用」下载资源，完成后试着断网拍照。原生工程支持 iOS 17 及以上版本。请按设备区分下载内容。

- **Xcode.zip** 带齐资源。解压后在 Mac 上打开 FloraFold.xcodeproj。选应用目标，在 Signing & Capabilities 启用自动签名，选择自己的 Team 和唯一 Bundle ID。连接自己的 iPhone 或 iPad，在设备上信任电脑，按提示启用开发者模式，再在 Xcode 选择该设备运行。个人免费签名有时限，先导出重要作品再重新签名。
- **unsigned.ipa** 是为真机编译的 ARM64 未签名包。供有合适证书和描述文件的开发者签名使用，不能在 Safari 点击安装。分发前按实际签名方式配置设备和授权。没有 TestFlight 邀请或 App Store 上架。
- **Simulator.zip** 只在 Mac 对应 iOS 模拟器中运行。解压后将 .app 拖入已启动的模拟器。它无法在手机上安装。

[Apple 设备部署](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices) · [免费个人团队限制](https://developer.apple.com/help/account/basics/about-your-developer-account) · [TestFlight](https://developer.apple.com/testflight/)

### 在 Mac 上验证 iPhone 和 iPad

1. 从同一个 Release 取 `iOS-Xcode.zip` 和 `SHA256SUMS`。在下载目录运行 `shasum -a 256 FloraFold-*-iOS-Xcode.zip`，把结果与对应版本的摘要比较。解压，打开工程，选 FloraFold 方案。可以先用模拟器试一次。
2. 按上面的签名步骤选自己的 Team、唯一的 Bundle ID 和连接的真机，按 Run。用同一签名身份和 Bundle ID 复测升级。无需把 Apple 账号、私钥或描述文件交给其他人。
3. 在花房点左上角，选「夏荷」和「暖石拱廊」，保存一束《荷风》。调一片叶子，更新同一作品，回到窗台。强制关闭后在飞行模式重开，检查窗景、两条版本与日期，试试从旧版另存、横竖屏、随笔输入、摄影和文件导出。试用时请用虚构的文字。
4. 反馈时记录机型、系统及 Xcode 版本、应用版本、触发步骤和结果。请遮盖个人账号、设备标识、证书信息与私人随笔。

## Android

仅安装来自[项目官方 Release](https://github.com/CharlesKeeling65/FloraFold/releases) 的已签名 APK，核对包名与签名指纹。使用支持 WebGL 2 的系统 WebView。系统与所在地区可能限制通过浏览器安装。请保留系统安全检查。如果旧试验包签名不同，请先备份作品，避免卸载引起的数据丢失。

本项目仅个人非商业免费。成片用于接单、广告和宣传推广须事先取得书面授权。详见仓库 LICENSE。

Android 10 及以上，包名 `io.github.charleskeeling65.florafold`。首个发布证书的 SHA-256 指纹如下。

```text
a4526a72793cab8ad9430d6f2d1a8dccf79faeb24758388fcdfade14b6f417b4
```

安装前可以用 Android SDK 的 `apksigner verify --verbose --print-certs` 核对 APK。发布页的 `SHA256SUMS` 用于核对下载文件内容。签名证书指纹与文件摘要是两个不同的值。升级前请核对包名与证书，建议另存作品文件。参见 [Android 应用签名](https://developer.android.com/studio/publish/app-signing)。

在 Android 上，作品保存在应用内的 IndexedDB 中。0.12.0 将花房设置与作品一并写入数据库，另保留陈列与光照的兼容副本。卸载会丢失本地数据，请先在作品库下载备份。

<a id="release"></a>
## 持续构建与发布

[Mobile packages 工作流](https://github.com/CharlesKeeling65/FloraFold/actions/workflows/mobile.yml) 支持手动构建。开发分支会生成短期测试产物。仅在主线可达的稳定版标签（例如 `v0.11.0`）与 `package.json` 完全对应时才进入发布步骤。标准托管环境使用 Ubuntu 和 macOS。工作流不登录 Apple 账户，不开通计费，不上传到应用商店。

0.12.0 的主线标签仅构建和发布 Android，iOS 继续引用独立版本 `ios-v0.12.0`。Android 任务在一次性模拟器用同一测试签名安装 0.11.0，保存作品后覆盖升级。文件选择器返回测试用系统文档 URI，实际写入、解密、恢复与重开均由应用完成。文件管理器的人机交互仍需真机确认。签名交接在草稿中进行，签名材料留在本机。

1. 在仓库根目录使用 Node 24，运行 `npm ci` 和 `npm run build:mobile`，确认公开目录与清单变化。`mobile/ios/Studio` 是两套原生应用共用的构建输出。它只包含工作室运行资源，不读取浏览器的个人资料。预览或导出涉及个人内容时另行保管。
2. Android 在 SDK 36、build-tools 36.0.0 和 JDK 下执行 `bash mobile/android/build.sh`。iOS 用 Xcode 执行 `bash mobile/ios/build.sh`。`python3 mobile/validate.py` 对比应用内每个文件。Android 测试使用临时签名在一次性模拟器中离线重开。iPhone 与 iPad 测试通过 WebKit 的辅助功能控件完成相同路径。真实设备的耗电、签名有效性和分享面板另测。
3. 默认由维护者保管 Android 密钥。在新标签的 Android 任务完成后，于干净的对应标签工作树执行下方命令。脚本核对来源、任务和标签，下载本次未签名包，在本机签名并只把 APK 交给发布草稿。如果发布任务已经因等待签名而退出，在同一个 run 重跑发布任务即可。不要重建 Android 后复用旧包。
4. 0.12.0 仅用本机签名。其他版本只有在维护者明确配置了 `FLORAFOLD_KEYSTORE`（加密 PKCS12 的 Base64，别名 florafold）与 `FLORAFOLD_KEY_PASSWORD` 两个 Actions Secrets 时才启用托管签名。两个路径都按仓库固定的公钥指纹验签，逐项核对 APK 与测试包的内容，复核两平台资源，生成校验清单，再从草稿发布。普通分支测试不需要发布密钥。
5. 停止分发时撤下有问题的 Release，并用更高版本号修复。不要强推标签或覆盖已发布包。网页可通过新提交恢复上一版 `docs`，已安装离线版还需检查更新。恢复前先备份作品。

```sh
# 只向脚本提供运行编号和本机受保护的文件路径
bash mobile/android/return.sh "$RUN_ID" "$KEYSTORE_FILE" "$PASSWORD_FILE"
```

Xcode 下载包已经包含 Studio 目录。只想调试 iOS 时，可直接打开其根目录下的 xcodeproj。上面的构建和发布命令仅在完整源码仓库执行。

## 迁移文件验证

本地 Swift 工具链可单测导出文件的分块写入、校验和临时文件清理。先用 `npm run test:transfer` 创建隔离测试文件，再执行以下命令。此项不依赖 Apple 签名，不覆盖系统文件选择界面。

```sh
swiftc -parse-as-library mobile/ios/App/FileExport.swift tools/test-library-export.swift -o dist/check-library-export
dist/check-library-export dist/transfer/test-only.florafold dist/transfer/test-plain.florafold
```
