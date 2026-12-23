# 腾讯云 COS 私有存储

在此目录执行 `npm ci --omit=dev --ignore-scripts`，把当前目录及安装好的依赖打进服务端部署包。纯本地磁盘模式无需安装 COS SDK。执行 `npm test` 可离线检查模拟客户端。

1. 在云函数同地域新建专用的**私有读写**标准存储桶，禁止公共访问，保持版本控制关闭。设置 `COS_BUCKET` 为完整桶名（含 APPID 后缀），`COS_REGION` 为地域名，例如 `ap-guangzhou`。未设置地域时读取 `TENCENTCLOUD_REGION`。
2. 只给运行角色授予前缀 `gifts/v1/*` 下对象的 `cos:PutObject`、`cos:GetObject` 和 `cos:DeleteObject` 权限。例子中的地域、APPID 和桶名需换成自己的值。不要授权列桶或整个账号。[最小权限示例](https://cloud.tencent.com/document/product/436/38618)
3. Web 函数须在可信的 SCF 入口按请求读取平台注入的 `X-Scf-Secret-Id`、`X-Scf-Secret-Key` 和 `X-Scf-Session-Token`，依次映射到传给 `createCosStore` 的 `TENCENTCLOUD_SECRETID`、`TENCENTCLOUD_SECRETKEY` 和 `TENCENTCLOUD_SESSIONTOKEN`。使用每个请求独立的配置对象，勿修改全局环境、透传普通客户端同名字段或记录原始请求头。[Web 函数请求头](https://cloud.tencent.com/document/product/583/56124)
4. 为 `gifts/v1/7d/` 和 `gifts/v1/30d/` 分别设置 8 天和 31 天到期删除，兜底清理无人再次打开的花信。服务端应在每次读取时检查更短的分享期限，撤回时立即删除。实际留存可能长于阅读期限。开启版本控制会让防覆盖请求头失效，并可能保留历史版本。[上传防覆盖](https://cloud.tencent.com/document/product/436/7749) · [生命周期](https://cloud.tencent.com/document/product/436/17029)

```json
{
  "version": "2.0",
  "statement": [{
    "effect": "allow",
    "action": ["cos:PutObject", "cos:GetObject", "cos:DeleteObject"],
    "resource": ["qcs::cos:ap-guangzhou:appid/1250000000:examplebucket-1250000000.ap-guangzhou.myqcloud.com/gifts/v1/*"]
  }]
}
```

每封花信存一个二进制对象，含元数据在内最大 3 MiB。写入禁止覆盖，每次读取只请求该对象。使用同地域默认源站域名，部署后核对内网解析及账单。[内网流量免费](https://cloud.tencent.com/document/product/436/56556)，存储容量、读写请求、云函数和面向用户的外网下行仍需计入预算。部署前设置预算告警、限流和可关闭的上传入口。
