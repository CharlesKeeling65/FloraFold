<div align="center">

# FloraFold · 插花工作室

**同一束花，看看插进花瓶和包成礼物有什么不同。**

A browser-based 3D flower studio. Arrange a few stems, fold the wrapping paper and take a photograph.

**[在线体验 · Open Studio](https://charleskeeling65.github.io/FloraFold/)** · [下载单文件原型](https://github.com/CharlesKeeling65/FloraFold/raw/refs/heads/main/docs/index.html) · [操作指南](docs/design.md) · [产品设计](planning/product.md)

</div>

[![FloraFold 实际运行截图。左侧是六种花材，中间是可旋转的瓶插作品，右侧可调整选中的花枝。](media/studio.png)](https://charleskeeling65.github.io/FloraFold/)

## 试做一份「春日来信」

点击上方「在线体验」，或下载 HTML 文件并用启用了 WebGL 2 的浏览器打开。所有花材都由代码在本机生成。页面不需要登录，不会把作品上传到服务器。界面语言为简体中文。

1. **找出后排的花。** 拖动画布空白处环视，滚轮推近。点花或从「已插花枝」选取，拖动花枝改变朝向和倾角。点击花材卡可以再加一枝。
2. **让出一点空间。** 选择「修剪」，剪短一枝，去掉一片遮挡花朵的叶子。试试撤销，再从上方切到「手捧花」。
3. **换一层外纸。** 在「包装」里调换内外层顺序，试一张半透明纸。丝带可以独立换色或移除。换回花瓶后，包装搭配仍会保留。
4. **选一朵花对焦。** 打开「摄影」，点花设置焦平面，试试 35、50、85 mm 镜头和不同光圈。点击「导出图片」检查方形构图，然后下载 PNG。

| 为手捧花搭配包装 | 在摄影模式下观察光影 |
| --- | --- |
| ![手捧花与纸层面板](media/wrapping.png) | ![摄影面板与花束](media/camera.png) |

**保存作品** 会下载可继续编辑的 `.flower.json`，下次用「打开」载入。**导出图片** 会下载 1600 × 1600 PNG。关闭网页前请自行保存。桌面支持 Ctrl / Cmd + S、Ctrl / Cmd + Z、Shift + Ctrl / Cmd + Z。窄屏使用底栏切换面板，再点当前面板可收起。

## Run locally

Open [docs/index.html](docs/index.html) from a local checkout, or build from source with Node.js 20+.

```sh
git clone https://github.com/CharlesKeeling65/FloraFold.git
cd FloraFold
npm ci
npm test
npm start
```

Open [localhost:4173](http://127.0.0.1:4173). Run `npm run build` after editing the source to regenerate the self-contained page. No API keys or external asset services are needed.

## 原型边界

当前版本用于评审摆放、修剪、包装和摄影流程。公开版使用原创程序化花材，包含粉荔枝玫瑰、奶油洋牡丹、珊瑚郁金香、白色小雏菊、蓝紫飞燕草和圆叶尤加利。示例中有 13 枝，目前最多 15 枝和 6 层包装纸。

- 剪短采用参数化重建，选叶使用编号。花冠重叠只提醒，不会自动推开。包装采用折面近似，极端角度可能穿插。
- 景深按深度缓冲近似计算，透明纸和细花瓣的边缘可能与真实摄影不同。手机端文件下载及实际性能仍需真机验证。
- 设计文档描述目标版本。原型作品格式为 `FloraFold/1`，仅供本原型存取。使用自有花材替换程序模型时，请先确认公开分发范围。

## 代码和评审资料

| 内容 | 入口 |
| --- | --- |
| 花瓣、叶片、花瓶、纸张、丝带 | [garden.js](src/garden.js) |
| 拾取、视角与光学预览 | [view.js](src/view.js) · [optics.js](src/optics.js) |
| 交互、存档与历史 | [app.js](src/app.js) · [state.js](src/state.js) |
| 产品与测试 | [需求](planning/requirements.md) · [交互](planning/interaction.md) · [验收](planning/testing.md) · [追踪矩阵](planning/traceability.csv) |

欢迎通过 [Issues](https://github.com/CharlesKeeling65/FloraFold/issues) 反馈最难摆放的一枝花，附上浏览器、操作步骤和不含个人信息的截图即可。

Built with [Three.js](https://threejs.org/) and [esbuild](https://esbuild.github.io/). The bundled page includes the Three.js MIT notice.
