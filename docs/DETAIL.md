# 实现细节

## 组成

插件只有两个入口文件，全部是纯 JavaScript，不需要构建，也没有第三方依赖：

- `index.js`：Host 端（Node）。通过 DSH 的 `webServer` 注册需要登录认证的同源内部路由，负责读取状态、上传/替换图片、移除图片、保存不透明度，并把文件保存在本机 DSH 数据目录。
- `client.js`：浏览器端。通过 `slots` 把设置项注入「设置 → 通用设置 → 常规」，通过 `locale` 注册中英文文案，通过 `theme.overrideTokens` 给界面底色叠加半透明遮罩，并用 `document.body` 的背景显示壁纸。

## 文件与存储位置

数据保存在 `$DSH_HOME/data/dsh-plugin-wallpaper/`。没有设置 `DSH_HOME` 时，默认使用 `~/.dsh/data/dsh-plugin-wallpaper/`（Windows 上即 `C:\Users\<用户名>\.dsh\data\dsh-plugin-wallpaper\`）。

- `wallpaper.png`、`wallpaper.jpg` 或 `wallpaper.webp`：当前壁纸的原始字节。只保留一张，不压缩、不缩放、不裁剪。
- `state.json`：`{ "version": 1, "opacity": 30, "image": { "ext": "png", "mime": "image/png", "size": 123456, "rev": "..." } | null }`。`rev` 用于生成带缓存的图片地址；`opacity` 始终保留，移除图片不会重置它。

写入时先写同目录临时文件，再重命名为正式文件；状态文件也采用同样的原子替换方式。插件不接收客户端传来的文件路径，也不允许任意路径读写。

## 接口

所有路由都由 `webServer.register` 以 `kind: "exact"`、`auth: "required"` 注册。修改类操作额外要求调用者的 `peer.principal.kind === "owner"`，其他已认证请求返回 403。

| 方法 | 路径 | 作用 |
|---|---|---|
| GET | `/dsh-plugin-wallpaper/api/state` | 返回 `{ image: { url, mime, size } \| null, opacity }` |
| GET | `/dsh-plugin-wallpaper/api/image` | 返回当前壁纸；带 `rev` 的地址使用不可变缓存 |
| POST | `/dsh-plugin-wallpaper/api/image` | 请求体为图片原始字节，上传或替换壁纸 |
| DELETE | `/dsh-plugin-wallpaper/api/image` | 移除当前壁纸，保留不透明度 |
| PATCH | `/dsh-plugin-wallpaper/api/opacity` | 请求体为 `{ "opacity": 0–100 的整数 }` |

上传时不信任扩展名和 `Content-Type`，按文件内容的特征字节识别 PNG（`89 50 4E 47 0D 0A 1A 0A`）、JPEG（`FF D8 FF`）或 WebP（`RIFF....WEBP`）；其余内容返回 415。单个请求体上限 20 MB（20971520 字节），超出返回 413。

客户端在提交前先按 MIME 和扩展名做一次快速检查并提示错误；Host 端校验才是最终依据。错误响应体为 `{ "code": "unsupported-format" | "too-large" | "invalid-opacity" | "forbidden" | "not-found" | "method-not-allowed" | "internal-error" }`。

## 界面与背景

- 设置项通过 `ctx.slots.register` 注册到 `settings.general.item`（「设置 → 通用设置 → 常规」分组），`id` 为 `wallpaper`，`order` 为 40，沿用 DSH 的行间距、字号、边框和颜色变量；按钮使用 `@deepseek-ai/dsh-client-ui-primitives/client` 的 `Button`。
- 无壁纸时的「选择图片」与已设置壁纸时的「更换」都使用 `outline` 变体（细边框次要按钮）；「移除」保持无边框的 `ghost` 变体但使用危险色文字和危险色悬停背景，与「设置 → 模型」页的编辑/删除按钮保持同一层级。三者同为 `sm` 尺寸，边框不会改变布局。
- 壁纸地址放在 `<html>` 的自定义属性与 CSS 变量上，激活时给 `<html>` 添加 `data-dsh-plugin-wallpaper`，由样式把 `body` 的背景设为 `center / cover / no-repeat / fixed`，并把 `body`、`#root` 的底色设为透明。关闭或卸载插件时删除属性、样式和 CSS 变量，界面恢复原样。
- 遮罩通过 `ctx.theme.overrideTokens("dsh-plugin-wallpaper", ...)` 覆盖 `--dsw-alias-bg-base` 与 `--dsw-specific-sidebar-fill`。浅色主题使用 `rgba(255,255,255, 1 - opacity)`，深色主题使用 `rgba(21,21,23, 1 - opacity)`；主题切换时由 DSH 自动选用对应颜色。输入框、卡片等仍使用原有的不透明层级色。
- 不透明度为 0 时遮罩完全不透明，壁纸不可见；为 100 时遮罩完全透明，壁纸完整显示。默认 30。
- 滑杆支持鼠标/触摸拖动时实时预览、松开后 PATCH 保存；键盘 ←/→ 每次 ±1%，Shift+←/→ 每次 ±10%，Home/End 到 0/100，按键松开或失焦时保存。保存失败会回滚到上一次已保存的值并显示错误。
- 滑杆右侧的数字输入框与滑杆共用同一个 0–100 整数值，界面不显示百分号。输入框首次通过点击或 Tab 聚焦时自动全选当前数字，便于直接覆盖；已聚焦后再次点击仍正常定位光标，拖拽可选择部分数字。编辑期间只保存草稿，不更新滑块、壁纸或触发保存；按 Enter 或失焦时一次性提交并保存，Esc 取消并恢复当前值。严格校验为 1–3 位数字：101–999 在提交时收敛到 100，空值、非数字、小数、负号或超过三位视为无效并恢复当前实际值，不发送请求；前导零在提交后规范化（如 `007` → `7`）。输入值无效或与当前值相同时不保存；保存失败时输入框随运行状态回滚。
- 同步失败时在设置项下方显示一行错误；下一次成功操作或刷新页面后恢复。

## 卸载与清理

在 DSH 中禁用或卸载插件会移除设置项、注入的样式和遮罩，界面恢复默认背景；**已保存的壁纸与不透明度不会被自动删除**，以免误删。

如果需要彻底清理，先禁用/卸载插件，再手动删除数据目录 `$DSH_HOME/data/dsh-plugin-wallpaper/`。重新安装插件时，如果旧文件仍在，会自动继续使用原来的壁纸与不透明度。

## 限制

仅支持 Web 界面，且为全局单张壁纸；不支持 GIF/AVIF/SVG/HEIC、裁剪、旋转、滤镜、多图轮播、按会话设置或云同步。壁纸只保存在本机，不会跨设备同步。
