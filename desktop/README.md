# FloraFold 0.8.0 · Linux 桌面版

Tauri 2 和 Rust 在 Linux x86-64 桌面上运行同一套 Three.js 工作室。可离线使用，内含七束展示作品、27 组 75 款花材。按「新建」打开鸢尾花篮，或从空瓶开始。点「玫瑰」选一种长势，选中已插花枝后可更换花型。试试「花器」中的大小花篮和迷你花束。

## 使用安装包

此版本为未签名的本地试用包，面向有 GTK 3、WebKitGTK 4.1 和 WebGL 2 的 Ubuntu 22.04 amd64 图形桌面。安装前先在包所在目录核对旁附的 SHA-256 摘要，确认来源后再选择安装。系统缺少依赖时，apt 可能需要联网下载。

```sh
sha256sum -c florafold_0.8.0_amd64.deb.sha256
sudo apt install ./florafold_0.8.0_amd64.deb
```

安装后可在应用菜单中搜索 FloraFold，或在终端执行 `florafold`。系统包名为 `florafold`。如需卸载，在系统软件管理器移除该包。也可以免安装运行独立的 `FloraFold` 文件，或执行旁边的 `./启动工作室.sh`。如果显示异常，关闭工作室后试试 `./启动工作室.sh --software`，软件渲染速度会降低。

「保存作品」打开系统文件对话框，保留文件名末尾的 `.flower.json`。关闭前请手动保存。下次用「打开」读回文件，或在同一版本的 Web 工作室中继续编辑。旧版本可能无法读取新增花型或花器参数。使用「导出图片」预览和保存 PNG。在线寄花信请使用 Web 工作室。

## 从源码构建

准备 Node.js 20.19 及以上、稳定版 Rust 和 Cargo、C 编译器、pkg-config、GTK 3 与 WebKitGTK 4.1 的 Linux 开发包。参见 [Tauri 2 环境准备](https://v2.tauri.app/start/prerequisites/)。首次下载依赖需要联网。打包还需要 dpkg、dpkg-dev、desktop-file-utils。在仓库根目录执行以下命令。

```sh
npm ci
npm test
npm run build
npm run test:desktop
npm run package:desktop
```

打包脚本使用 Cargo.lock 构建优化版 ELF，检查 Web、Cargo 和 Tauri 版本号，通过 dpkg-shlibdeps 生成所需运行库列表，向 `dist/linux/` 写入 .deb 和摘要。程序、菜单入口、图标及本说明为全部安装文件。没有安装钩子或常驻服务器。

开发时可直接运行 `npm run start:desktop`，或用 `npm run build:desktop` 生成 `desktop/target/debug/florafold-desktop`。指定了 CARGO_TARGET_DIR 时从对应目录取二进制文件。

## 架构与数据

- `node build.mjs --desktop` 只向 dist/desktop-app 写入入口页和已审查的花材包。Tauri 通过内置协议加载，不启动 HTTP 服务。桌面构建忽略 GIFT_ORIGIN，拒绝加载本机私有预设。系统文件、个人作品和凭据不参与打包。
- Three.js 负责交互、花间距、绣球形变、光影和摄影。窗口导航限制在内置应用源。页面仅加载本地资源和列入摘要的脚本，保留 Tauri 通信。
- 打开文件沿用系统文件选择器和工作室的导入校验。保存时前端只提供文件名建议与字节，Rust 限制格式与大小，检查 PNG 标识和作品结构，通过 GTK 对话框确定位置。写完临时文件再替换目标，取消时保留修改标记。单次导出上限是 64 MiB。

## 复测

```sh
dpkg-deb --info dist/linux/florafold_0.8.0_amd64.deb
dpkg-deb --extract dist/linux/florafold_0.8.0_amd64.deb dist/deb-audit
dist/deb-audit/usr/bin/florafold --smoke
```

最后一步需要独立图形会话。测试依次检查七个预设及缩略图、旧三束的 1200 × 1600 PNG、新四束的 1600 × 1600 PNG、空瓶四枝、换型保参、撤销、大小花篮、迷你花束与纸口宽度。仅传入 `--smoke` 时，保存命令才在临时目录试写、回读核对并清理。测试最终应显示 `GUI DONE` 并正常退出。普通启动时须另测原生文件对话框。

在 Xvfb 下验证 WebGL 2 并不代表确认真实硬件加速。Wayland、独显性能、视频编码、系统分享、安装和卸载仍需在相应设备上单独确认。Web 浏览器回归见[验收文档](../planning/testing.md)。
