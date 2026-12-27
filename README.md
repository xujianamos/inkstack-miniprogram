# 墨栈博客微信小程序

墨栈博客（InkStack）的只读微信小程序：浏览已发布文章（列表、标签筛选、搜索、Markdown 详情、分享）。基于 **Taro 4 + React + TypeScript** 构建，编译为微信小程序。

后端接口由主仓库 `fullstack-blog`（Next.js）提供，接口契约与设计见主仓库 `docs/superpowers/specs/2026-12-27-wechat-miniprogram-design.md`。

## 接口

| 接口 | 说明 |
| --- | --- |
| `GET /api/v1/site` | 站点标题、描述、默认封面 |
| `GET /api/v1/tags` | 有已发布文章的标签及文章数 |
| `GET /api/v1/posts?page=&pageSize=&tag=&search=` | 已发布文章列表 |
| `GET /api/v1/posts/[slug]` | 已发布文章详情（原始 Markdown 正文，调用后累加浏览量） |
| `GET /api/v1/images?url=` | 同域图片代理（白名单：Vercel Blob、GitHub 头像） |

## 登录与「我的」

- 微信登录：`wx.login()` 取 `code` → 主仓库 `POST /api/v1/auth/wechat/login` 换 `openid` 并签发 Bearer Token，token 存本地存储（key `inkstack_token`）；之后需登录的请求带 `Authorization: Bearer <token>`，遇到 401 自动清除 token 回到未登录态。
- 「我的」tab：展示头像、昵称、手机号；支持更换头像（`chooseAvatar` → `POST /api/v1/me/avatar`）、保存昵称（`nickname` 输入 → `PATCH /api/v1/me`）、授权手机号（`getPhoneNumber` → `POST /api/v1/me/phone`，需企业主体小程序且绑定后不可自助修改）、退出登录、注销账号（二次确认 → `DELETE /api/v1/me`）。
- 主仓库需配置环境变量：`WECHAT_APP_ID`、`WECHAT_APP_SECRET`、`WECHAT_TOKEN_SECRET`（可选，未配置时复用 `AUTH_SECRET`）；本地联调需在主仓库 `.env.local` 配置 `WECHAT_APP_SECRET` 并用真实 AppID 在微信开发者工具调试。
- 微信后台前置：`chooseAvatar`、`nickname` 输入、`getPhoneNumber` 属于隐私接口，需在「用户隐私保护指引」中声明头像、昵称、手机号信息；首次调用时会弹出微信官方隐私授权弹窗。

## 环境变量

- `.env.development`：`TARO_APP_API_BASE=http://localhost:3000`（本地联调）
- `.env.production`：`TARO_APP_API_BASE=https://<已备案域名>`（上线前替换为绑定 Vercel 的已备案自有域名）

## 本地开发

```bash
# 1. 先启动主仓库（fullstack-blog）的 Next.js 服务
cd ../fullstack-blog && npm run dev

# 2. 安装依赖并开启小程序监听构建
cd ../inkstack-miniprogram
npm install
npm run dev:weapp
```

用微信开发者工具导入本目录 `inkstack-miniprogram/`（`project.config.json` 已指定 `miniprogramRoot: "./dist"`），本地联调时在「详情 → 本地设置」勾选「不校验合法域名」。

## 构建与测试

```bash
npm test               # vitest：markdown 解析、代码高亮、请求层、图片/链接工具、列表 hook
npm run build:weapp    # 输出到 dist/
npm run smoke:runtime  # 构建后在 Node 中冒烟检查 Taro 运行时能否正常初始化（需先 build）
```

> 说明：Taro 4.3.3 的 `@tarojs/runtime/dist/bom/raf.js` 在微信小程序构建下会被 webpack ProvidePlugin 注入自引用导入，导致运行时抛 `Cannot access 'c' before initialization`。仓库通过 `patches/@tarojs+runtime+4.3.3.patch`（`postinstall` 自动执行 `patch-package`）应用了上游 4.4.0 的修复；升级 Taro 到包含该修复的版本后可删除补丁与 `patch-package` 依赖。

## 发布步骤

1. 在微信公众平台注册小程序，名称建议「墨栈博客」，选择与博客内容一致的服务类目并填写简介。
2. 将注册得到的 AppID 替换到 `project.config.json` 的 `appid`（当前为占位值 `touristappid`）。
3. 把已备案自有域名绑定到 Vercel，并在部署环境配置主站的 `NEXT_PUBLIC_APP_URL=https://<已备案域名>`、`WECHAT_APP_ID`、`WECHAT_APP_SECRET`（可选 `WECHAT_TOKEN_SECRET`）；在微信公众平台「开发管理 → 开发设置 → 服务器域名」把该域名配置为 **request 合法域名** 和 **uploadFile 合法域名**（头像上传用 `Taro.uploadFile`；图片展示经主站 `/api/v1/images` 同域代理，无需 downloadFile 合法域名）；并在「用户隐私保护指引」中声明头像（chooseAvatar）、昵称输入、手机号信息。
4. 本地 `npm run build:weapp` 后，用微信开发者工具导入本目录、预览并上传版本，在微信公众平台提交审核。

## 目录结构

```
src/
├── app.config.ts       # 页面与 tabBar 配置
├── app.ts / app.scss   # 应用入口与全局样式
├── assets/             # tabBar 占位图标（scripts/generate-tabbar-icons.mjs 生成）
├── components/
│   ├── MarkdownView/   # markdown-it token → Taro 原生组件的渲染器
│   └── PostCard/       # 文章卡片
├── hooks/usePostList.ts # 列表分页、刷新、加载更多
├── pages/
│   ├── index/          # 首页（列表 + 搜索入口）
│   ├── tags/           # 标签页（tab）
│   ├── posts/          # 标签筛选 / 搜索结果列表
│   ├── post/           # 文章详情（Markdown、分享）
│   └── mine/           # 我的（微信登录、资料、注销）
├── services/           # request 封装、api（只读）与 auth（登录/资料）
├── types/api.ts        # 接口响应类型
└── utils/              # markdown、code-highlight、image-url、link、format、auth-storage
```
