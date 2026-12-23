# CFFF 平台部署指南

本项目为**纯前端静态站点**，无需后端服务、数据库或外网账号，适合直接部署到校园网 / CFFF 内网教学平台。

## 1. 架构特性

- **零外部 CDN 依赖**：无 Google Fonts 或外网脚本，内网离线环境开箱即用。
- **相对路径打包**：`vite.config.ts` 已设置 `base: './'`，既支持根路径部署，也支持挂载在任意子路径（如 `/quantum-canvas/`）。
- **HTTP 内网分享兼容**：在非 HTTPS 或 iframe 环境下点击「分享」，会自动降级为传统复制或弹窗手动复制链接 / JSON。
- **可定制平台标识**：通过构建环境变量 `VITE_APP_TITLE` 与 `VITE_APP_SUBTITLE` 替换左上角名称与副标题，无需改动源码。

## 2. 方式一：直接托管静态产物 `dist/`（推荐）

在构建机（Node.js 20+）执行：

```bash
npm ci
npm run build
```

若需自定义平台名称，可在构建前注入环境变量（PowerShell 示例）：

```powershell
$env:VITE_APP_TITLE="CFFF 量子教学平台"
$env:VITE_APP_SUBTITLE="Quantum Lab"
npm run build
```

Linux / macOS 示例：

```bash
VITE_APP_TITLE="CFFF 量子教学平台" VITE_APP_SUBTITLE="Quantum Lab" npm run build
```

将生成的 `dist/` 目录上传至静态服务器，并参考 [deploy/nginx.conf](../deploy/nginx.conf) 配置 Nginx：

- `/assets/` 启用长期缓存（`immutable`）
- `/index.html` 设为 `no-cache`，确保更新后学生刷新即可看到新版
- 如需子路径部署（例如 `/quantum-canvas/`），取消 `deploy/nginx.conf` 末尾注释并调整路径即可

## 3. 方式二：Docker 容器部署

```bash
docker build -f deploy/Dockerfile -t quantum-canvas:latest .
docker run -d --name quantum-canvas -p 8080:80 quantum-canvas:latest
```

构建时也可自定义平台标识：

```bash
docker build -f deploy/Dockerfile \
  --build-arg VITE_APP_TITLE="CFFF 量子教学平台" \
  --build-arg VITE_APP_SUBTITLE="Quantum Lab" \
  -t quantum-canvas:latest .
```

## 4. 课堂投屏与演示建议

1. **切换亮色主题**：白天教室开灯投影时，点击顶栏太阳图标切至高对比学术浅色主题。
2. **开启「投屏模式」**：点击顶栏「投屏模式」隐藏左侧门面板与编辑控件、放大右侧图表与讲解卡字号；按 `Esc` 或再次点击按钮退出。
3. **翻页笔 / 键盘控制**：`←` / `→` 逐列单步回放，`Space` 播放或暂停，讲解卡与布洛赫球轨迹会同步更新。
4. **互动「测一次」**：在右侧「计算基概率」卡片点击「测一次」，演示单次测量如何使叠加态随机坍缩到单一基态（并记录累计分布），点击「恢复叠加」回到理论视图。
