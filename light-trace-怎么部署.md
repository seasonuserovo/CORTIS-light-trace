# 部署到 GitHub Pages

这一份是**目录版**（不是单文件），6.8 MB，117 个文件。用它部署，网页加载会快很多。

> 先回答那个问题：**是的，部署完之后手机可以直接用网址打开**，
> 比如 `https://你的用户名.github.io/light-trace/`。
> 网址在任何人手机上、任何浏览器里都能开，不用下载任何东西。

---

## 一、在 GitHub 上建一个仓库

1. 打开 <https://github.com/new>
2. **Repository name** 填 `light-trace`（名字随便改，但要用英文）
3. **Public** 一定要选 **Public**（Private 的话 Pages 要另外付费）
4. 其它默认，**不要**勾 "Add a README file"
5. 点 **Create repository**

---

## 二、把文件推上去

### 方式 A：用 GitHub 网页（最简单，不用装任何东西）

1. 打开你刚建的仓库页面
2. 点 **uploading an existing file**
3. 把 `light-trace-pages` 文件夹里的**全部内容**拖进去：
   - `index.html`
   - `styles.css` / `journey.css` / `travel.css`
   - `js` 文件夹
   - `assets` 文件夹
   - `.nojekyll`（拖不进去就跳过，GitHub 现在也能正常发布）

   > ⚠️ **别拖文件夹本身**，要拖文件夹**里面的东西**。
   > 浏览器一次最多传 100 个文件，这里正好 117 个 —— 如果卡住，
   > 用下面的方式 B 更稳。

4. 等上传完，提交（Commit changes）

### 方式 B：用命令行（推荐，117 个文件一次搞定）

在这个文件夹上**右键 → 在终端中打开**（Windows 11 是「在文件资源管理器中打开」→ 勾选「终端」），然后逐行粘贴：

```bash
git init
git add -A
git commit -m "LIGHT TRACE"
git branch -M main
git remote add origin https://github.com/你的用户名/light-trace.git
git push -u origin main
```

推送时会要你登录：**用 Personal Access Token，不要用密码。**

拿 token 的方法：GitHub 右上角头像 → **Settings** → 最下面 **Developer settings** →
**Personal access tokens** → **Tokens (classic)** → **Generate new token (classic)** →
勾选 `repo` 和 `public_repo` → 生成，复制那串字符（只显示一次）。
粘贴密码时粘这个 token，粘贴后按回车（屏幕上不会显示字符，是正常的）。

---

## 三、打开 Pages

1. 回到仓库页面，点 **Settings**
2. 左边栏 → **Pages**
3. **Build and deployment** → Source 选 **Deploy from a branch**
4. Branch 选 **main**，文件夹选 **/ (root)**
5. 点 **Save**

等 1–3 分钟，页面上会出现一行绿色的 **Your site is live at**，
后面就是你的网址。

---

## 四、确认

打开那个网址，首页应该是一个**软木板**，上面有护照、演唱会票、应援球和一本手账。

想分享给别人，就把这个网址发出去：

```
https://你的用户名.github.io/light-trace/
```

手机上打开也完全一样 —— 而且**加载比那个 9.5 MB 的单文件快得多**。

---

## 几个可能的问题

| 现象 | 原因 | 怎么办 |
|---|---|---|
| 网址 404 | Pages 还没建好 | 等几分钟，或回 Settings → Pages 重新 Save 一次 |
| 页面空白、图片不出来 | 文件没传全 | 检查 `js` 和 `assets` 两个文件夹在不在 |
| 样式不对 | CSS 没传 | 检查三个 .css 文件在不在根目录 |
| 想改内容 | 改完重新 push | `git add -A` → `git commit -m "update"` → `git push` |

**改的时候**：源文件在
`C:\Users\admin\Documents\Codex\2026-12-16\hi-2\outputs\light-trace\`。
改完之后要把改动同步到这个部署文件夹 —— 跟我说一声，我来帮你重新打包。

---

## 顺便：也可以部署那个单文件版

如果你更喜欢「一个文件」的形式（比如想放在网盘里分享），
`LIGHT TRACE.html` 也可以直接传到 Pages —— 把它改名成 `index.html` 放进去就行。
只是 9.5 MB 的单文件首屏加载会慢一些。

**我的建议：用目录版。** 网址一样，体感快很多。
