export default defineAppConfig({
  pages: [
    "pages/index/index",
    "pages/tags/index",
    "pages/posts/index",
    "pages/post/index",
    "pages/mine/index",
  ],
  window: {
    backgroundTextStyle: "light",
    navigationBarBackgroundColor: "#ffffff",
    navigationBarTitleText: "墨栈博客",
    navigationBarTextStyle: "black",
    backgroundColor: "#f5f6f8",
  },
  tabBar: {
    color: "#666666",
    selectedColor: "#1f6feb",
    backgroundColor: "#ffffff",
    list: [
      {
        pagePath: "pages/index/index",
        text: "首页",
        iconPath: "assets/tab-home.png",
        selectedIconPath: "assets/tab-home-active.png",
      },
      {
        pagePath: "pages/tags/index",
        text: "标签",
        iconPath: "assets/tab-tags.png",
        selectedIconPath: "assets/tab-tags-active.png",
      },
      {
        pagePath: "pages/mine/index",
        text: "我的",
        iconPath: "assets/tab-mine.png",
        selectedIconPath: "assets/tab-mine-active.png",
      },
    ],
  },
});
