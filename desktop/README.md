# FloraFold Linux 桌面原型

面向 Linux x86-64 的开发预览。双击本机构建的 `FloraFold`，或在终端运行同目录的 `./启动工作室.sh`。无需启动本地服务器。打开「绣球与铁线莲」，在「调整 → 花间距」选「自动轻微避让」，打开挤压限位和绣球回弹。把两朵绣球轻轻推近，再移开观察外层小花。

「保存作品」打开系统保存对话框，请保留 `.flower.json` 扩展名。关闭前手动保存。下次点「打开」选回文件，或在同一版本的 Web 工作室中继续编辑。「导出图片」可预览和保存 PNG。当前以离线创作为主，在线寄信请使用 Web 工作室。

## 在源码目录构建

需要 Node.js 20.19 及以上、稳定版 Rust 和 Cargo、C 编译器、pkg-config，以及 Linux 的 GTK 3、WebKitGTK 4.1 开发包。系统依赖可参见 [Tauri 2 环境准备](https://v2.tauri.app/start/prerequisites/)。已有运行库的电脑可以直接运行编译好的程序。图形桌面需要 WebGL 2。

在仓库根目录执行以下命令。首次下载依赖需要联网。

```sh
npm ci
npm run test:desktop
npm run build:desktop
./desktop/start-linux.sh
```

也可执行 `npm run start:desktop` 构建并运行。默认产物为 `desktop/target/debug/florafold-desktop`。指定了 `CARGO_TARGET_DIR` 时取该目录下的 `debug/florafold-desktop`。复制到同一台机器的其他文件夹时，可改名为 `FloraFold`，与 `desktop/start-linux.sh` 一起放置。若显示异常，可先检查 `ldd ./FloraFold`，再尝试 `./start-linux.sh --software` 使用软件渲染，速度会降低。

## 与 Web 共用的部分

- `node build.mjs --desktop` 把工作室入口和公开花材打到 `dist/desktop-app/`。Tauri 2 通过应用内协议加载它们，不启动 HTTP 服务。桌面构建忽略 `GIFT_ORIGIN`，移除花信邮票服务入口。切换回 Web 只需执行 `npm run build`。
- Three.js 保留手势、拾取、花间距、绣球形变、光影、摄影和作品格式。桌面进程不参与每帧渲染。窗口导航限于内置应用源。页面策略只放行本地脚本、内嵌脚本摘要、本地资源和 Tauri 通信。
- 打开文件沿用系统文件选择器和工作室的导入校验。保存时前端仅交给 Rust 名称建议和字节。Rust 限定格式及 64 MiB 大小，检查 PNG 标识、作品结构，由 GTK 对话框决定目标位置。写完临时文件后再替换目标。取消不清除修改标记。
- `desktop/Cargo.lock` 固定 Rust 依赖。构建目录、工具链和测试作品均不提交。当前仅适配 Linux，未制作签名安装包。视频编码依赖系统 WebKitGTK，尚未实测桌面版短片导出。

## 复测

```sh
npm test
npm run build
npm run test:desktop
npm run start:desktop -- --smoke
```

最后一条需要图形环境。它会依次打开三束花、生成 PNG、从空瓶插入四枝并保存作品。仅在传入 `--smoke` 时，保存命令会在临时目录写入、回读核对后清理。程序打印 `GUI DONE` 并正常退出。普通启动时须另测系统对话框。Web 浏览器回归步骤见[验收文档](../planning/testing.md)。

本次在 Ubuntu 22.04 x86-64、WebKitGTK 4.1 和独立 Xvfb 显示下运行。系统默认图形配置下 WebGL 2 可用，访问部分显卡设备时收到权限警告。未确认独显加速，不据此推断实际桌面帧率。

|场景|实际结果|
|---|---|
|三束示例|飞燕草 22 枝、绣球 7 枝、洋牡丹 15 枝均导出 1200 × 1600 PNG，经 Rust 落盘回读一致|
|空瓶四枝|开启自动避让，添加四枝后保存可编辑作品，回读通过|
|原生文件操作|在正常启动的 GTK 保存对话框写出 22 枝作品。重启加载 15 枝示例，再用「打开」恢复到 22 枝|
|桌面到 Web|Chrome 从绣球示例打开桌面保存的作品，再保存后的 JSON 与原作品逐字段一致|
|待验|Web 到桌面的反向回读、Wayland 与独显性能、系统分享、视频编码和安装包分发|
