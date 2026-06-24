# 设计师灵感库 - Vercel 云端部署版

## 一键部署 3 步走

### 第 1 步：登录 Vercel
打开 https://vercel.com ，点击右上角 **Sign Up** → 选择 **Continue with GitHub**（用 GitHub 账号登录）。

> 没有 GitHub 账号？去 https://github.com 免费注册一个（30 秒）。

### 第 2 步：部署项目

**方法 A - 命令行部署（推荐，2分钟）：**

```bash
# 1. 进到部署目录
cd "deploy-vercel"

# 2. 安装 Vercel CLI
npm i -g vercel

# 3. 登录（会弹出浏览器）
vercel login

# 4. 部署（全部选默认即可）
vercel --prod
```

**方法 B - 网页端上传：**

1. 把 `deploy-vercel` 文件夹上传到 GitHub 新建仓库
2. 在 Vercel 中点击 **Add New → Project**
3. 选择该仓库，直接点 Deploy

### 第 3 步：获取链接

部署成功后你会得到一个类似这样的链接：

```
https://灵感库.vercel.app
```

把链接发给任何人在任何设备上打开，搜索和下载都能正常使用。

---

## 文件说明

```
deploy-vercel/
├── api/
│   ├── search.js       # 搜索代理（Vercel Serverless Function）
│   └── download.js     # 图片下载代理（绕过防盗链）
├── index.html          # 前端页面（CSS + JS 内联）
├── vercel.json         # Vercel 路由配置
└── package.json        # 项目配置
```

## 费用

**完全免费。** Vercel Hobby 计划：
- 每月 100GB 流量
- 每月 100 小时 Serverless 执行时间
- 无需绑定信用卡

对于个人灵感库使用场景完全足够。
