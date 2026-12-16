# 马小鲜的幸福日记 · 自建版

把原来 Kimi 托管的恋爱日记站，改成 **免费、自己掌控** 的静态网站：

- **网页代码** 放在 GitHub 公开仓库里，由 GitHub Pages 免费托管 → 得到一个固定网址
- **日记文字和照片** 在浏览器里用你们的密码加密（PBKDF2 + AES-256-GCM）后，也存进同一个仓库的 `data/` 目录
- 仓库是公开的，但里面只有 **密文**；没有密码的人（包括 GitHub 上的路人）只能看到一堆乱码文件
- 不建私有仓库、不需要第二个人注册 GitHub：**看 = 打开网址 + 输密码**；**写 = 密码 + 一个写入令牌（只保存在自己设备上，填一次）**

> ⚠️ 密码只在你们脑子里 / 设备里，**不会上传到任何地方，也无法找回**。忘了密码 = 内容永远打不开。请把密码和「幸福日记备份」文件夹一起收好。

---

## 一、一次性准备（约 15 分钟，只需做一次）

### 第 1 步：新建公开仓库

1. 用 GitHub 账号（Marlon4F）登录 <https://github.com>
2. 右上角 `+` → **New repository**
3. Repository name 填：`happy-diary`（必须一字不差，网址才会是 `https://marlon4f.github.io/happy-diary/`）
4. 选择 **Public**（免费；不要选 Private）
5. 不要勾选 “Add a README file” 等任何初始化选项 → **Create repository**

### 第 2 步：把网站文件传上去

在新建的空仓库页面，点 **uploading an existing file**（或 `Add file → Upload files`），把本文件夹 `happy-diary` 里的这些**拖进网页**：

```
index.html
app.js
styles.css
sw.js
manifest.webmanifest
favicon-32.png
apple-touch-icon.png
icon-192.png
icon-512.png
icon-maskable-512.png
README.md（可选）
```

- 全部文件都在同一层（没有子文件夹），在文件选择框里全选一起上传即可
- **不要**手动创建 / 上传 `data/` 文件夹 —— 它会由网站第一次初始化时自动写进仓库
- 拖完后点绿色按钮 **Commit changes**

### 第 3 步：打开 GitHub Pages

1. 仓库顶部 **Settings** → 左侧 **Pages**
2. Build and deployment → Source 选 **Deploy from a branch**
3. Branch 选 **main**、目录选 **/ (root)** → **Save**
4. 等 1~2 分钟，页面上会出现 `Your site is live at https://marlon4f.github.io/happy-diary/`

### 第 4 步：生成「写入令牌」（fine-grained PAT）

这个令牌只用来让网站替你把加密后的日记提交到这一个仓库。

1. GitHub 右上角头像 → **Settings** → 左下 **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**
2. Token name：随便写，例如 `happy-diary-write`
3. Expiration：建议 365 天（到期后再生成一个，在网站「设置」里更换即可）
4. **Repository access**：选 *Only select repositories* → 只勾 **`happy-diary`**
5. **Repository permissions**：展开 **Contents** → 选 **Read and write**（Metadata 会自动变成 Read-only）
6. 点 **Generate token**，立刻复制 `github_pat_xxxxxxxx` 开头的那串（只显示这一次）

> 想给另一台手机单独一个令牌也可以：同样步骤再生成一个（比如叫 `happy-diary-phone`），以后手机丢了只吊销那一个。

### 第 5 步：打开网站，跟着向导走 4 步

用浏览器打开 **https://marlon4f.github.io/happy-diary/** ：

1. **设置打开密码**：自己设置（至少 8 位，建议 16 位以上或 4 个不相关的词），输入两遍
2. **粘贴写入令牌**：粘贴第 4 步的 `github_pat_…`，点「验证并继续」
3. **导入旧日记**：点「选择备份文件夹」，选中电脑上的 **`幸福日记备份`** 整个文件夹（里面有 `diary.json` 和 `photos/` 48 张照片），会显示「已读取：20 篇日记、48 张照片」
4. **开始加密上传**：等进度条走完（第一次 48 张照片约 10 秒 ~ 1 分钟，取决于网速），完成后自动进入日记本 ✅

> 如果电脑上已经没有备份文件夹，跳过第 3 步即可从空白开始；备份还在 `D:\迅雷\代码\幸福日记备份\` 可以直接用。

### 第 6 步：另一台设备（她的手机）

1. 手机浏览器打开同一个网址 `https://marlon4f.github.io/happy-diary/`
2. 输入密码 → 就能看到全部日记和照片（不需要令牌，是只读的）
3. 想写日记：点右下角「记一笔」，会弹窗让填一次写入令牌 → 粘贴 → 以后就能写了
4. 想更像 App：浏览器菜单 →「添加到主屏幕」（iPhone：分享 → 添加到主屏幕）

---

## 二、日常怎么用

| 想做什么 | 怎么做 |
| --- | --- |
| 看日记 | 打开网址 → 输密码（自己设备上勾了「记住密码」就自动进） |
| 写 / 改 / 删日记 | 点右下角「记一笔」或卡片右上角的 ✏️ / 🗑️（需要令牌，已填过就不用再填） |
| 评论日记 | 每篇日记底部「写评论」→「我是」「评论对象」已默认选好（我是=另一方，评论对象=日记作者），需要可切换 → 写内容 →「发出评论」。每条评论会显示 **评论人 · 评论对象 · 评论时间 · 内容**，右上角 × 可删除（删除也需要令牌） |
| 换称呼 / 家名 / 在一起的日子 | 右上角 ⚙️ 设置 |
| 换设备 / 不想让这台设备继续免密 | 设置 → 「锁定」→ 会清掉本机记住的密码，回到锁屏 |
| 吊销令牌（怀疑泄露 / 过期） | GitHub → Settings → Developer settings → Fine-grained tokens → Delete；再到网站设置里粘贴新令牌 |
| 手动备份 | GitHub 仓库 → Code → Download ZIP（里面 `data/` 是密文，没密码打不开） |

**工作原理简述**

- 看：浏览器从 `https://marlon4f.github.io/happy-diary/data/` 下载密文，用你的密码在本地解密后显示
- 写：浏览器加密后通过 GitHub 接口（用你的令牌）把新密文 commit 回仓库 → Pages 1~2 分钟内自动重新发布
- 写作者自己的设备有令牌，直接从接口读最新内容，所以写完立刻看到；另一台设备若刚好在发布前 1 分钟内刷新，可能晚一分钟看到新内容，再刷一次即可
- 两台设备同时写：后提交的一方会自动拉取最新数据并重试（最多 3 次）
- 评论和日记文字存在同一份 `data/diary.enc` 里（同一把密码加密），发评论/删评论各 1 次 commit，不产生新的照片文件；改日记时原有评论会保留

---

## 三、安全与隐私说明

- ✅ 仓库里只有：HTML / CSS / JS / 图标（公开的页面壳）、`data/meta.json`（只有随机盐和加密参数）、`data/diary.enc`（日记密文）、`data/photos/<编号>.enc`（每张照片单独加密的密文）
- ✅ 照片文件名用随机编号（如 `p2k9x1a8bc.enc`），不包含原名、标题、作者
- ✅ 加密：PBKDF2-SHA256（310,000 次迭代）派生 256 位密钥 → AES-256-GCM 加密；每次写入用新的随机 IV；密文自带校验，密码错了直接解不开
- ⚠️ 仓库是公开的，会被 GitHub 存档/搜索。**永远不要把密码写进仓库的 README、Issue、commit message 里**；也不要把 `data/` 目录里的密文拿去贴给别人
- ⚠️ GitHub 账号本身要安全：开启两步验证；令牌只给 `happy-diary` 一个仓库的 Contents 权限，泄露了也只能改这一个仓库的密文（看到密文也读不出内容，顶多删掉，所以备份也重要）
- ⚠️ 本站写了 `<meta name="robots" content="noindex">`，减少被搜索引擎收录，但依然无法阻止别人访问网址看到「请输入密码」的界面

---

## 四、容量与额度（GitHub 免费版，实测/官方说明）

| 项目 | 限额 | 你们的用量 |
| --- | --- | --- |
| 公开仓库个数 / 协作者 | 不限 | 1 个 |
| GitHub Pages 站点大小 | 建议 ≤ 1 GB | 初始约 0.3 MB（图片压缩后 48 张 ≈ 11.3 MB） |
| Pages 每月流量（软限） | 100 GB / 月 | 一次完整加载 ≈ 11 MB（图片懒加载，看多少下多少） |
| 单文件大小 | ≤ 100 MB（Pages 部署上限 100 MB） | 每张加密照片 25 KB ~ 0.9 MB |
| REST API | 5,000 次 / 小时（已授权） | 写一篇带 3 张照片的日记 ≈ 10 次调用；只是看日记不用 API |

照片在**上传前**会在浏览器里压缩：最长边 1600px、WebP 质量 0.82（不支持 WebP 的浏览器退回 JPEG）。按现在平均每张约 240 KB 估算，1 GB ≈ 还能存四千张左右；日常两个人写完全用不完。

---

## 五、常见问题

**忘密码了怎么办？**
没办法。仓库里只有密文，没有密码没有任何后门能解。请把密码写在只有你们知道的地方。

**为什么不用 Private 私有仓库？**
私有仓库本身免费且不限个数，但「私有仓库直接开 Pages」需要付费 Pro（$4/月），而且开出来的 Pages 站点本身仍是公开地址；要访问限制还得另外搞，麻烦。现在的方式免费、不露明文、只靠密码。

**提示「保存失败」？**
看弹窗下方的具体原因：
- 「令牌无效或已过期」→ 重新生成令牌，在 ⚙️ 设置里粘贴新的
- 「令牌没有写入权限」→ 确认建令牌时 Repository permissions → Contents 选了 **Read and write**
- 「找不到仓库或文件」→ 确认仓库叫 `happy-diary` 且在 `Marlon4F` 名下
- 「另一台设备刚好也在写」→ 再点一次保存

**换了新手机 / 清了浏览器数据？**
打开网址输密码就能看；写日记时再填一次令牌即可。

**以后改了网站代码怎么更新？**
把新的 `index.html` / `app.js` / `styles.css` / `sw.js` 在 GitHub 仓库页面上传覆盖（Add file → Upload files）→ Commit；等 1~2 分钟自动生效。`data/` 不用动。Service Worker 是「网络优先」，不用手动清缓存。

**想换网址（自定义域名）** —— 可选，需要自己买域名并在仓库 Settings → Pages → Custom domain 里配置；一般不必。

---

## 六、文件说明

```
happy-diary/                  ← 上传到 GitHub 仓库的内容（根目录）
├─ index.html                 页面骨架
├─ app.js                     全部逻辑：加密、锁屏、向导、时间线、编辑器、GitHub 提交
├─ styles.css                 手账风样式（与原站同款色板/拍立得/胶带/时间线）
├─ sw.js                      Service Worker（离线可开页面壳，不缓存数据）
├─ manifest.webmanifest       PWA 清单（可添加到主屏幕）
├─ favicon-32.png / apple-touch-icon.png / icon-192.png / icon-512.png / icon-maskable-512.png   图标（原站同款）
└─ README.md                  本说明

data/                         ← 网站初始化后自动出现在仓库里（不要手动改）
├─ meta.json                  加密参数（迭代次数、随机盐）
├─ diary.enc                  日记文字密文
└─ photos/<随机编号>.enc      每张照片的密文
```

开发/测试辅助文件在上一级 `happy-diary-dev/`（mock GitHub 服务器、端到端测试脚本、截图），不需要上传到仓库。