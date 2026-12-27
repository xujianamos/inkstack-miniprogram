// 冒烟检查：在 Node 中模拟小程序全局对象加载 dist/app.js，确认 Taro runtime 能正常初始化
// 背景：Taro 4.3.3 的 @tarojs/runtime/dist/bom/raf.js 会被 ProvidePlugin 注入自引用导入，
// 触发 "Cannot access 'c' before initialization"（已通过 patches/@tarojs+runtime+*.patch 修复）。
// 用法：先 npm run build:weapp，再 npm run smoke:runtime
const path = require("node:path");

const target = { webpackJsonp: [] };
global.wx = new Proxy(target, {
  get(t, prop) {
    if (prop in t) return t[prop];
    return (opts, ...rest) => {
      if (opts && typeof opts === "object") {
        if (typeof opts.success === "function") opts.success({});
        if (typeof opts.complete === "function") opts.complete({});
      } else if (typeof opts === "function") {
        opts({});
      } else if (typeof rest[0] === "function") {
        rest[0]({});
      }
      return {};
    };
  },
});
global.App = () => {};
global.Page = () => {};
global.Component = () => {};
global.Behavior = (o) => o;
global.getApp = () => ({});
global.getCurrentPages = () => [];
global.requirePlugin = () => ({});

try {
  require(path.resolve(__dirname, "..", "dist", "app.js"));
  console.log("APP_LOADED_OK");
} catch (error) {
  console.error("APP_LOAD_ERROR:", error);
  process.exit(1);
}
