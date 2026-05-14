# 上线指南（首次部署约 10 分钟）

## 一、注册两个免费账号（你来做，我替不了）

### 1. Turso（数据库）

1. 打开 https://app.turso.tech/
2. 用 GitHub / Google / 邮箱注册
3. 进控制台 → 点 **Create Database**
   - Name: `tama-clash`
   - Group: 默认就行
   - Location: 选离朋友近的（亚洲选 `nrt`/`hnd`）
4. 进刚创建的 database → 复制两个东西：
   - **Database URL**（形如 `libsql://tama-clash-xxx.turso.io`）
   - **Auth Token**（点 "Create Token"，过期时间选 Never）

### 2. Vercel（部署平台）

1. 打开 https://vercel.com/signup
2. **用 GitHub 登录**（最方便，部署也不用额外授权）
3. 同意默认权限即可

---

## 二、推到 GitHub

1. 打开 https://github.com/new
2. Repository name: `tama-clash`（或随便）
3. **Private 或 Public 都行**（朋友间玩 Private 也可以）
4. 不要勾任何 "Initialize this repository"
5. 创建后，把 GitHub 给你的两行命令告诉我，我来推：
   ```
   git remote add origin git@github.com:你的用户名/tama-clash.git
   git push -u origin main
   ```

---

## 三、Vercel 导入项目

1. 进 https://vercel.com/new
2. Import 刚才的 GitHub 仓库
3. Framework Preset 会自动识别为 Next.js — 不用改
4. 展开 **Environment Variables**，填两个：
   ```
   TURSO_DATABASE_URL = libsql://tama-clash-xxx.turso.io
   TURSO_AUTH_TOKEN   = （第一步复制的 token）
   ```
5. 点 **Deploy**

2-3 分钟后部署完成，会给一个 `https://tama-clash-xxx.vercel.app` URL，发给朋友就能玩。

---

## 以后更新

改完代码：
```bash
git add -A
git commit -m "改了点啥"
git push
```
Vercel 自动重新部署。

---

## 数据库不会丢

Turso 的免费层：9 GB 存储 / 10 亿读 / 2500 万写 每月。朋友间玩 100 年都用不完。

数据库 schema 由代码在第一次连接时自动创建（`CREATE TABLE IF NOT EXISTS`），不需要手动跑 migration。

---

## 自定义域名（可选）

Vercel dashboard → Project → Settings → Domains → 加上自己的域名就行。
