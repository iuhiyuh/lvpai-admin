# 外网访问部署指南

本文档介绍如何让外网用户访问管理后台系统的多种方案。

## 📋 方案概览

| 方案 | 适用场景 | 难度 | 成本 | 推荐度 |
|------|---------|------|------|--------|
| 内网穿透 | 临时测试/演示 | ⭐ | 免费/低价 | ⭐⭐⭐ |
| Vercel/Netlify | 静态部署/个人项目 | ⭐⭐ | 免费 | ⭐⭐⭐⭐⭐ |
| 云服务器 | 生产环境/团队使用 | ⭐⭐⭐ | 付费 | ⭐⭐⭐⭐ |

---

## 🚀 方案一：内网穿透（最快，适合测试）

### 1.1 使用 ngrok（推荐，免费版）

```bash
# 1. 安装 ngrok
brew install ngrok  # macOS
# 或从官网下载: https://ngrok.com/

# 2. 注册账号获取 authtoken（免费）
# 访问: https://dashboard.ngrok.com/get-started/your-authtoken

# 3. 配置 token
ngrok config add-authtoken YOUR_AUTHTOKEN

# 4. 启动穿透（本地项目需先运行 npm run dev）
ngrok http 3000

# 5. 复制输出的公网地址，如: https://xxxx.ngrok.io
```

**优点**：
- ✅ 快速设置，5分钟搞定
- ✅ 免费版可用
- ✅ 自动 HTTPS
- ✅ 支持自定义域名（付费版）

**缺点**：
- ❌ 免费版地址每次重启会变
- ❌ 适合临时使用

### 1.2 使用 frp（自建，稳定）

如果你有自己的服务器，可以使用 frp 搭建稳定的内网穿透：

```bash
# 服务器端（公网服务器）
wget https://github.com/fatedier/frp/releases/download/v0.51.0/frp_0.51.0_linux_amd64.tar.gz
tar -xzf frp_0.51.0_linux_amd64.tar.gz
cd frp_0.51.0_linux_amd64

# 编辑 frps.ini
[common]
bind_port = 7000

# 启动服务端
./frps -c frps.ini

# 本地端（你的电脑）
# 编辑 frpc.ini
[common]
server_addr = YOUR_SERVER_IP
server_port = 7000

[web]
type = http
local_port = 3000
custom_domains = admin.yourdomain.com  # 需要域名指向服务器IP

# 启动客户端
./frpc -c frpc.ini
```

---

## 🌐 方案二：Vercel 部署（推荐，免费静态托管）

### 2.1 使用 Vercel（最简单，免费）

```bash
# 1. 安装 Vercel CLI
npm install -g vercel

# 2. 在项目目录登录
cd lvpai-admin
vercel login

# 3. 部署
vercel

# 4. 后续更新只需
vercel --prod
```

**配置 `vercel.json`**（可选）：

```json
{
  "version": 2,
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "dist"
      }
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ]
}
```

**优点**：
- ✅ 完全免费
- ✅ 自动 HTTPS
- ✅ CDN 加速
- ✅ 自动部署（GitHub 集成）
- ✅ 全球访问快速

**缺点**：
- ❌ 需要在构建时配置环境变量
- ❌ 某些云开发功能可能需要额外配置

### 2.2 使用 Netlify（备选）

```bash
# 1. 安装 Netlify CLI
npm install -g netlify-cli

# 2. 登录
netlify login

# 3. 初始化并部署
netlify init
netlify deploy --prod
```

---

## 🖥️ 方案三：云服务器部署（生产环境推荐）

### 3.1 使用 Nginx + 云服务器

#### 步骤 1: 构建项目

```bash
cd lvpai-admin
npm run build
# 构建产物在 dist 目录
```

#### 步骤 2: 上传到服务器

```bash
# 使用 scp 上传
scp -r dist/* root@YOUR_SERVER_IP:/var/www/admin/

# 或使用 rsync
rsync -avz dist/ root@YOUR_SERVER_IP:/var/www/admin/
```

#### 步骤 3: 配置 Nginx

创建 `/etc/nginx/sites-available/admin`:

```nginx
server {
    listen 80;
    server_name admin.yourdomain.com;  # 替换为你的域名
    
    # 重定向到 HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name admin.yourdomain.com;
    
    # SSL 证书（使用 Let's Encrypt 免费证书）
    ssl_certificate /etc/letsencrypt/live/admin.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/admin.yourdomain.com/privkey.pem;
    
    root /var/www/admin;
    index index.html;
    
    # 支持 Vue Router 的 history 模式
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
    
    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
}
```

启用配置：

```bash
sudo ln -s /etc/nginx/sites-available/admin /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### 步骤 4: 配置 SSL 证书（Let's Encrypt 免费）

```bash
# 安装 certbot
sudo apt install certbot python3-certbot-nginx

# 申请证书
sudo certbot --nginx -d admin.yourdomain.com

# 自动续期已配置
```

---

## 🔧 方案四：修改 Vite 配置允许局域网访问

已在 `vite.config.js` 中添加 `host: '0.0.0.0'` 配置。

### 使用方法：

```bash
# 1. 启动开发服务器
npm run dev

# 2. 查看本地 IP 地址
# macOS:
ifconfig | grep "inet " | grep -v 127.0.0.1

# Windows:
ipconfig

# 3. 外网用户访问
http://YOUR_LOCAL_IP:3000
```

**注意**：
- ⚠️ 仅适用于同一局域网（如公司内网）
- ⚠️ 需要防火墙允许 3000 端口
- ⚠️ 如果不在同一局域网，需要配合内网穿透使用

---

## 📝 环境变量配置

如果使用部署方案，需要配置环境变量：

### Vercel 环境变量

在 Vercel 项目设置中添加：
- `VITE_CLOUD_ENV_ID`: 云开发环境 ID

### 本地 .env 文件

创建 `.env.production`:

```env
VITE_CLOUD_ENV_ID=cloud1-5g85ndiq8179fa8d
```

修改 `vite.config.js` 支持环境变量：

```javascript
export default defineConfig({
  // ... 其他配置
  define: {
    'process.env.VITE_CLOUD_ENV_ID': JSON.stringify(process.env.VITE_CLOUD_ENV_ID)
  }
})
```

---

## 🔒 安全建议

1. **使用 HTTPS**：所有生产环境都应使用 HTTPS
2. **配置 CORS**：在云开发控制台配置允许的域名
3. **访问限制**：考虑添加 IP 白名单或登录验证
4. **定期更新**：保持依赖包和服务器系统更新

---

## ⚠️ CORS 权限配置（重要！）

### 问题说明

如果遇到错误：`cors permission denied, please check if XXX in your client cloud1-5g85ndiq8179fa8d domains`

这是因为微信云开发需要在控制台配置允许的域名/IP白名单。

### 解决步骤

#### 方法一：配置域名（推荐，生产环境）

1. **登录微信云开发控制台**
   - 访问：https://console.cloud.tencent.com/tcb
   - 或通过微信小程序后台 → 云开发 → 云开发控制台

2. **进入环境设置**
   - 选择环境：`cloud1-5g85ndiq8179fa8d`
   - 点击左侧菜单「环境设置」或「安全配置」

3. **配置 Web 安全域名**
   - 找到「Web 安全域名」或「Web 访问域名」设置
   - 点击「添加域名」
   - 输入你的域名，例如：
     - `https://admin.yourdomain.com`
     - `https://xxxx.vercel.app`（如果使用 Vercel）
     - `https://xxxx.ngrok-free.app`（如果使用 ngrok）

4. **保存配置**
   - 点击「保存」
   - 等待 1-2 分钟生效

#### 方法二：配置 IP 地址（临时测试）

⚠️ **注意**：云开发通常不支持直接配置 IP，建议使用域名。

如果必须使用 IP，可以：
1. 使用域名解析服务，将域名指向你的 IP
2. 或者使用内网穿透工具（如 ngrok）获取域名

#### 方法三：使用 ngrok 获取固定域名（推荐测试）

```bash
# 1. 注册 ngrok 账号（免费）
# 访问: https://dashboard.ngrok.com/

# 2. 获取固定域名（免费版需要验证邮箱）
# 在 ngrok 控制台 → Your Authtoken → 获取 token

# 3. 配置固定域名
ngrok config add-authtoken YOUR_TOKEN

# 4. 启动并指定域名（需要付费版）
ngrok http 3000 --domain=your-fixed-domain.ngrok-free.app

# 或使用免费版（每次地址会变）
ngrok http 3000
```

### 配置示例

**Vercel 部署**：
```
https://your-project.vercel.app
```

**ngrok 临时**：
```
https://xxxx-xxx-xxx.ngrok-free.app
```

**自定义域名**：
```
https://admin.yourdomain.com
```

### 验证配置

配置完成后：
1. 清除浏览器缓存
2. 重新访问管理后台
3. 检查控制台是否还有 CORS 错误

### 常见问题

**Q: 配置后还是报错？**
- 检查域名是否包含 `https://` 前缀
- 确认域名完全匹配（包括协议）
- 等待 1-2 分钟让配置生效
- 清除浏览器缓存

**Q: 使用 IP 地址可以吗？**
- 云开发通常不支持直接配置 IP
- 建议使用域名或内网穿透工具

**Q: ngrok 免费版地址会变怎么办？**
- 每次重启后需要重新配置域名
- 或升级到付费版获取固定域名

---

## 🚀 快速开始推荐

**临时测试**：使用 ngrok（方案一.1）
```bash
npm run dev  # 在另一个终端
ngrok http 3000
```

**正式部署**：使用 Vercel（方案二.1）
```bash
npm install -g vercel
vercel login
vercel --prod
```

**生产环境**：使用云服务器 + Nginx（方案三）
- 推荐阿里云/腾讯云
- 配置域名和 SSL 证书
- 使用 CDN 加速

---

## 📞 常见问题

### Q: Vercel 部署后无法调用云函数？
A: 需要在云开发控制台配置允许的域名（白名单）

### Q: 图片加载失败？
A: 检查云存储的访问权限和 CORS 配置

### Q: 如何自定义域名？
A: 在 Vercel/Netlify 设置中添加自定义域名，并配置 DNS 解析

---

**最后更新**: 2025-11

