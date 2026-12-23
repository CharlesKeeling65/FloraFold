<div align="center">

# FloraFold · 插花工作室

**从空花瓶开始，亲手摆好每一枝。换上包装，拍一张送给朋友。**

Arrange flowers in 3D, wrap a bouquet and take a photograph. Runs in your browser, even offline.

**[打开工作室](https://charleskeeling65.github.io/FloraFold/)** · **[从空白开始](https://charleskeeling65.github.io/FloraFold/#blank)** · [下载单文件版](https://github.com/CharlesKeeling65/FloraFold/raw/refs/heads/main/docs/index.html) · [操作指南](docs/design.md)

</div>

<a href="https://charleskeeling65.github.io/FloraFold/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="media/dark.png">
    <img src="media/studio.png" alt="FloraFold 实际界面，左边挑选花材，中央查看春日来信，右边查看花材用量和光照。">
  </picture>
</a>

## 挑一束开始改

| [春日来信](https://charleskeeling65.github.io/FloraFold/#spring) | [晴窗小雏菊](https://charleskeeling65.github.io/FloraFold/#meadow) | [蜜桃花礼](https://charleskeeling65.github.io/FloraFold/#peach) |
| :---: | :---: | :---: |
| [![粉玫瑰和珊瑚色郁金香的瓶插](media/spring.webp)](https://charleskeeling65.github.io/FloraFold/#spring) | [![白色小雏菊与飞燕草的瓶插](media/meadow.webp)](https://charleskeeling65.github.io/FloraFold/#meadow) | [![蜜桃色手捧花与缎面蝴蝶结](media/peach.webp)](https://charleskeeling65.github.io/FloraFold/#peach) |
| 瓶插 · 13 枝 | 瓶插 · 9 枝 | 手捧花 · 12 枝 |

三张图均由公开版直接导出。点图进入对应作品，或在工作室点「新建」切换示例。编辑前无需登录，作品只在浏览器中处理。关闭页面前记得保存。

## 试着做一次插花

1. **选一枝。** 点击花材卡，或把它拖到画布上。花茎会落在瓶口或手捧握点。点花瓣、叶片或花茎都能选中整枝，蓝色轮廓标出选中的部分。被挡住时可从「已插花枝」选取。
2. **摆好位置。** 左右拖动花头调整伸展方向，上下拖动提起或插深。切换「落点」「倾斜」「提插」「转枝」可以单独微调。拖动画布空白处环视，滚轮或双指缩放。点「俯视」检查前后间距。
3. **整理枝叶。** 在「修剪」里剪短花茎、移除或恢复叶片。切成手捧花，为每层纸选颜色和材质，调整内外次序，系上丝带。切回瓶插会保留包装设置。
4. **拍照。** 在「摄影」里选 35、50 或 85 mm 镜头，轻点花瓣对焦。可用光圈优先或手动曝光，试试不同色温和背景。导出前可预览无控件、无选框的方形照片。

| 手捧花与包装 | 摄影与曝光 |
| --- | --- |
| ![蜜桃花礼的纸层与丝带设置](media/wrapping.png) | ![春日来信的取景与相机设置](media/camera.png) |

**日夜外观** 默认跟随系统。点顶部撤销键旁的外观图标，可固定为浅色或深色。浏览器会在允许本地存储时记住选择。界面外观不改变作品背景、灯光或导出的 PNG。

| 想做的事 | 操作 |
| --- | --- |
| 保存后继续编辑 | 「保存作品」下载 `.flower.json`，下次用「打开」载入 |
| 发给朋友 | 「导出图片」→「下载图片」，得到 1600 × 1600 PNG |
| 临时切换手势 | 空格拖动环视，Shift 拖动提插，Alt 拖动转枝，Esc 取消当前拖动 |
| 撤销、重做、保存 | Ctrl / Cmd + Z、Ctrl / Cmd + Shift + Z、Ctrl / Cmd + S |
| 在窄屏上收起面板 | 再点一次底栏当前选项 |

## 公开版范围

- 六种花材由代码生成，包含粉荔枝玫瑰、奶油洋牡丹、珊瑚郁金香、白色小雏菊、蓝紫飞燕草和圆叶尤加利。每件作品最多 32 枝、6 层包装纸。页面可离线运行，无需下载其他模型或连接素材服务。
- 拖动时预览光影，松手后更新遮挡和反射。光照更新完成后再出图。可切换到「基础渲染」比较。花冠重叠只提醒，极端角度可能穿过包装。景深、透明纸和曝光均为实时近似。
- 请使用支持 WebGL 2 的现代浏览器，建议开启硬件加速。界面为简体中文。窄屏已做浏览器模拟检查，手机和平板的性能及文件下载仍需真机验证。
- 支持旧版公开作品 `FloraFold/1`。新版本按弯曲花茎定位插点，旧作品中花头位置可能略有变化。[产品规划](planning/product.md) 记录长期目标与早期试验，当前功能以此页和[操作指南](docs/design.md)为准。

## Run locally

Open [docs/index.html](docs/index.html) in a recent WebGL 2 browser, or build from source with Node.js 20+.

```sh
git clone https://github.com/CharlesKeeling65/FloraFold.git
cd FloraFold
npm ci
npm test
npm start
```

Visit [localhost:4173](http://127.0.0.1:4173). Run `npm run build` after editing the source. GitHub Pages serves the generated, self-contained `docs/index.html` from `main`. The build checks bundle inputs and the files in the Pages directory.

For an optional browser check, install Playwright locally with `npm install --no-save --package-lock=false playwright` and run `npx playwright install chromium`. Then run `node tools/theme-check.cjs docs/index.html dist/screens` to check contrast, appearance persistence, narrow layouts and identical PNG output across themes.

| 代码与评审资料 | 入口 |
| --- | --- |
| 花材、花瓶、包装与丝带 | [garden.js](src/garden.js) |
| 拖动、拾取与选中轮廓 | [gesture.js](src/gesture.js) · [selection.js](src/selection.js) · [optics.js](src/optics.js) |
| 动态光照与相机 | [view.js](src/view.js) · [lighting.js](src/lighting.js) · [transport.js](src/transport.js) |
| 界面、外观、存档与历史 | [app.js](src/app.js) · [theme.js](src/theme.js) · [state.js](src/state.js) |
| 产品与测试 | [需求](planning/requirements.md) · [交互](planning/interaction.md) · [验收](planning/testing.md) · [追踪矩阵](planning/traceability.csv) |

欢迎通过 [Issues](https://github.com/CharlesKeeling65/FloraFold/issues) 反馈最难摆放的一枝花。请附上浏览器、操作步骤和不含个人信息的截图。

Built with [Three.js](https://threejs.org/) and [esbuild](https://esbuild.github.io/). The bundled page includes the Three.js MIT notice.
