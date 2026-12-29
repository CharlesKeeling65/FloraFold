# FloraFold 离线移动工作室

iPhone、iPad 和 Android 共用内置花材、40 组示例、花房、摄影和制卡。首次打开无需连接电脑。使用原生文件选择器导入作品，导出备份后请确认目标位置已经生成文件。专属链接与邮票请使用 [Web 工作室](https://charleskeeling65.github.io/FloraFold/)。作品分别保存在当前 App 或浏览器中。卸载、移除数据或跨设备之前请下载作品工程，另存喜欢的照片。

## iPhone 和 iPad

普通用户在 Safari 打开[我的花房](https://charleskeeling65.github.io/FloraFold/?v=0100#room)，从分享菜单添加到主屏幕。原生工程支持 iOS 17 及以上版本。请按设备区分下载内容。

- **Xcode.zip** 带齐资源。解压后在 Mac 上打开 FloraFold.xcodeproj。选应用目标，在 Signing & Capabilities 启用自动签名，选择自己的 Team 和唯一 Bundle ID。连接自己的 iPhone 或 iPad，在设备上信任电脑，按提示启用开发者模式，再在 Xcode 选择该设备运行。个人免费签名有时限，先导出重要作品再重新签名。
- **unsigned.ipa** 是为真机编译的 ARM64 未签名包。供有合适证书和描述文件的开发者签名使用，不能在 Safari 点击安装。分发前按实际签名方式配置设备和授权。没有 TestFlight 邀请或 App Store 上架。
- **Simulator.zip** 只在 Mac 对应 iOS 模拟器中运行。解压后将 .app 拖入已启动的模拟器。它无法在手机上安装。

[Apple 设备部署](https://developer.apple.com/documentation/xcode/running-your-app-on-simulated-or-physical-devices) · [免费个人团队限制](https://developer.apple.com/help/account/basics/about-your-developer-account) · [TestFlight](https://developer.apple.com/testflight/)

## Android

仅安装来自项目官方 Release 的已签名 APK，核对包名与签名指纹。使用支持 WebGL 2 的系统 WebView。系统与所在地区可能限制通过浏览器安装。请保留系统安全检查。如果旧试验包签名不同，请先备份作品，避免卸载引起的数据丢失。

本项目仅个人非商业免费。成片用于接单、广告和宣传推广须事先取得书面授权。详见仓库 LICENSE。
