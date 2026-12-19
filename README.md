# Mark印时间胶囊

Mark印是一个写给十年后自己的时间胶囊。完整项目包含前端流程、Python 标准库后端和 SQLite 持久化，不依赖 npm 或第三方 Python 包。

## 本地运行

需要 Python 3.10 或更高版本。在项目根目录执行：

```powershell
python server.py
```

然后打开 <http://127.0.0.1:4173>。服务首次启动时会自动创建 `data/time_capsule.db`，表结构来自 `schema.sql`。运行产生的数据库文件不会提交到 GitHub，项目下载后会在本地自动生成。

也可以直接打开 `index.html` 查看界面，但要保存到 SQLite、恢复跨刷新数据和生成公开页面，仍需先启动 `server.py`。

## 功能流程

1. **先聊**。从 6 套本地问题体系中随机选择 5 个开放问题，最多记录 3 分钟。
2. **再整理**。使用 `app.js` 中的本地确定性总结逻辑，把回答提炼成一段正文。没有调用外部 AI 模型，也不会把问题原文逐条复制进正文。
3. **呈现卡片**。修改标题和正文，选择四种陪伴图风格，并选择仅本人可见或可公开。
4. **发送**。勾选文字归属确认后写入 SQLite。刷新页面会优先从服务端读取已保存胶囊，服务暂时不可用时保留浏览器本地缓存用于恢复界面。

保存成功后，页面会显示服务端生成的胶囊地址。公开胶囊可通过 `/capsule/<slug>` 阅读，私有胶囊需要浏览器保存的 `X-Capsule-Token` 才能读取。

## API

- `GET /api/health` 检查服务和 SQLite 是否正常。
- `POST /api/capsules` 创建或更新胶囊。更新已有胶囊时需要 `X-Capsule-Token`。
- `GET /api/capsules/<slug>` 获取胶囊数据。私有胶囊需要 `X-Capsule-Token`。
- `GET /capsule/<slug>` 返回公开阅读页面。私有胶囊不会通过此地址泄露正文。

## 目录说明

- `index.html` 页面结构和三阶段工作流
- `style.css` 桌面端与手机端样式
- `app.js` 对话、总结、主题推荐、保存和恢复逻辑
- `server.py` 标准库 HTTP 服务和 SQLite API
- `schema.sql` 数据库表结构
- `assets/time-capsule-cards/` 项目内自制 SVG 卡面资源
- `assets/vendor/lucide.js` 本地 Lucide 图标脚本

## 来源与引用

- Lucide 图标库 <https://lucide.dev/>，源码 <https://github.com/lucide-icons/lucide>
- Noto Sans SC 字体 <https://fonts.google.com/specimen/Noto+Sans+SC>
- DM Mono 字体 <https://fonts.google.com/specimen/DM+Mono>

四张时间胶囊卡面 SVG 是本项目内自制资源，未引用外部图片。页面字体在联网时从 Google Fonts 加载，图标脚本和卡面资源已随项目一并提供。
