## 把花房搬到另一台设备

[打开作品库](https://charleskeeling65.github.io/FloraFold/?v=0120#works) · [iPhone 与 iPad 通用版](https://github.com/CharlesKeeling65/FloraFold/releases/tag/ios-v0.12.0) · [换机说明](https://github.com/CharlesKeeling65/FloraFold/blob/v0.12.0/docs/design.md#library-transfer)

本页提供 Android 10 及以上版本的签名 APK、验签信息和 SHA-256 校验清单。iOS 继续使用已经发布的同版通用工程，需在 Mac 上自行签名后才能安装到真机。

### 从旧版本升级

下载 `FloraFold-0.12.0-android.apk`，在原应用上覆盖安装。保持系统安全检查开启，设备需要支持 WebGL 2 的系统 WebView。若提示签名冲突，先保留原应用和数据，核对[包名与发布证书](https://github.com/CharlesKeeling65/FloraFold/blob/v0.12.0/mobile/README.md#android)。卸载会移除本机作品和相册。

### 试一次换机

1. 打开《荷风》，保存一份构图。调整一枝后更新同一作品，记下心情，把它摆上窗台。
2. 进入「我的作品」或「成长相册」中的「备份与迁移」。设置密码，生成整库文件，再点「保存到文件」。
3. 把 `.florafold` 文件传到另一台设备，在同一入口选「从文件恢复」。核对作品、记录和花位，按需选「采用备份中的花房布置」。已有内容时建议先合并，发生冲突时会保留两个版本。
4. 关闭重开，核对窗景、日期、心情和两张历史图。从旧版另存一束，再确认原作仍在。

保留原设备和密码，直到完成核对。文件含私人随笔，请单独保管密码。仅迁移主动保存的内容。自动草稿、成片文件、花信和邮票不在整库中。单件 `.flower.json` 不包含相册。单个整库文件上限为 128 MiB。

项目仅供个人非商业使用。使用成片接单、宣传推广、投放广告等须事先取得书面授权。
