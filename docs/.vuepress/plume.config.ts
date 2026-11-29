/**
 * 查看以下文档了解主题配置
 * - @see https://theme-plume.vuejs.press/config/intro/ 配置说明
 * - @see https://theme-plume.vuejs.press/config/theme/ 主题配置项
 *
 * 请注意，对此文件的修改不会重启 vuepress 服务，而是通过热更新的方式生效
 * 但同时部分配置项不支持热更新，请查看文档说明
 * 对于不支持热更新的配置项，请在 `.vuepress/config.ts` 文件中配置
 *
 * 特别的，请不要在两个配置文件中重复配置相同的项，当前文件的配置项会覆盖 `.vuepress/config.ts` 文件中的配置
 */

import { defineThemeConfig } from "vuepress-theme-plume";
import { enCollections } from "./collections";
import { enNavbar } from "./navbar";
import { series } from "./series";

/**
 * 阅读设置中某个马卡龙品牌色的令牌，取值随深浅色模式切换
 */
function brandTokens(name: string): Record<string, string> {
  return {
    "--vp-c-brand-1": `var(--palette-${name}-1)`,
    "--vp-c-brand-2": `var(--palette-${name}-2)`,
    "--vp-c-brand-3": `var(--palette-${name}-3)`,
    "--vp-c-brand-soft": `var(--palette-${name}-soft)`,
  };
}

/**
 * @see https://theme-plume.vuejs.press/config/theme/
 */
export default defineThemeConfig({
  logo: "https://static.lucas04.top/favicon/favicon-256.png",

  appearance: true, // 配置 深色模式

  social: [
    { icon: "github", link: "https://github.com/Lucas04-nhr" },
    { icon: "mdi:twitter", link: "https://twitter.com/__Lucas04__" },
    { icon: "mdi:linkedin", link: "https://linkedin.com/in/lucas04" },
    { icon: "bluesky", link: "https://bsky.app/profile/lucas.lucas04.top" },
    // { icon: "gitlab", link: "https://gitlab.com/Lucas04" },
    // { icon: "bilibili", link: "https://space.bilibili.com/474539451" },
    // { icon: "zhihu", link: "https://www.zhihu.com/people/NHR-zh-cn" },
  ],
  navbarSocialInclude: ["github", "mdi:twitter"], // 允许显示在导航栏的 social 社交链接
  aside: true, // 页内侧边栏， 默认显示在右侧
  outline: [2, 4], // 页内大纲， 默认显示 h2, h3

  /**
   * 文章版权信息
   * @see https://theme-plume.vuejs.press/guide/features/copyright/
   */
  copyright: {
    license: {
      name: "CC-BY-NC-SA-4.0",
      url: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
    },
    author: {
      name: "Lucas",
      url: "https://github.com/Lucas04-nhr",
    },
  },

  prevPage: false, // 是否启用上一页链接
  nextPage: false, // 是否启用下一页链接
  createTime: true, // 是否显示文章创建时间
  linkPreview: true, // 是否启用鼠标悬停链接预览
  // relatedPosts: true, // 是否启用相关文章推荐

  /**
   * 专栏：跨集合的文章分组，定义见 `./series.ts`
   * @see https://theme-plume.vuejs.press/guide/features/
   */
  series,

  /**
   * 阅读设置：内容宽度、护眼背景、阅读辅助线、专注模式、继续阅读均使用默认值，
   * 额外开放品牌色选择。品牌色令牌引用 `theme/styles/custom_color.css` 中的
   * `--palette-*` 变量，深浅色模式各取一套；色块使用同色系的马克笔底色 `--mark-*`。
   * @see https://theme-plume.vuejs.press/guide/features/
   */
  readerPreferences: {
    brand: {
      presets: [
        { name: "pistachio", label: "Pistachio", color: "var(--mark-tip)", tokens: brandTokens("pistachio") },
        { name: "butter", label: "Butter", color: "var(--mark-note)", tokens: brandTokens("butter") },
        { name: "apricot", label: "Apricot", color: "var(--mark-warning)", tokens: brandTokens("apricot") },
        { name: "rose", label: "Rose", color: "var(--mark-danger)", tokens: brandTokens("rose") },
        { name: "lavender", label: "Lavender", color: "var(--mark-important)", tokens: brandTokens("lavender") },
        { name: "mist", label: "Mist", color: "var(--mark-info)", tokens: brandTokens("mist") },
      ],
    },
  },

  /* 站点页脚 */
  footer: {
    message:
      ' Powered by <a target="_blank" href="https://v2.vuepress.vuejs.org/">VuePress</a> & <a target="_blank" href="https://theme-plume.vuejs.press">vuepress-theme-plume</a> <br>',
    copyright:
      'All the contents are produced by Lucas under <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank">CC BY-NC-SA 4.0</a> unless otherwise noted. <br> <span id="beian-cn" style="display:none"><a target="_blank" href="https://beian.miit.gov.cn/">赣 ICP 备 2025066001 号</a><br></span>',
  },

  /* 过渡动画 @see https://theme-plume.vuejs.press/config/theme/#transition */
  transition: {
    page: true, // 启用 页面间跳转过渡动画
    postList: true, // 启用 博客文章列表过渡动画
    appearance: "soft-blur-fade", // 启用 深色模式切换过渡动画, 或配置过渡动画类型
  },

  locales: {
    "/": {
      encryptPageText:
        "This page is protected. Please enter the password to access.",
      /**
       * @see https://theme-plume.vuejs.press/config/theme/#profile
       */
      profile: {
        avatar: "https://github.com/Lucas04-nhr.png",
        name: "Lucas",
        description: "A student studying bioinformatics.",
        circle: true,
        location: "Denmark",
        organization: "Københavns Universitet",
      },

      navbar: enNavbar,
      collections: enCollections,

      /**
       * Tools collection 的侧边栏只匹配 `/tool/` 前缀，而网络工具的 permalink 使用 `/tools/`。
       * 这里为 `/tools/` 复用同一份根据 `docs/tools/` 自动生成的侧边栏，保持现有链接不变。
       */
      sidebar: {
        "/tools/": { items: "auto", prefix: "/tools/" },
      },

      // notFound: {
      //   code: "",
      // },

      /**
       * 公告板
       * @see https://theme-plume.vuejs.press/guide/features/bulletin/
       */
      // rc.215 renders an empty bulletin when none is configured; keep it off until one is needed.
      bulletin: {
        enablePage: false,
      },
      // bulletin: {
      //   layout: 'top-right',
      //   contentType: 'markdown',
      //   title: '',
      //   content: '',
      // },

      footer: {
        message:
          'Powered by <a target="_blank" href="https://v2.vuepress.vuejs.org/">VuePress</a> & <a target="_blank" href="https://theme-plume.vuejs.press">vuepress-theme-plume</a> <br>',
        copyright:
          'All the contents are produced by Lucas under <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank">CC BY-NC-SA 4.0</a> unless otherwise noted. <br> <span id="beian-cn" style="display:none"><a target="_blank" href="https://beian.miit.gov.cn/">赣 ICP 备 2025066001 号</a><br></span> See <a target="_blank" href="https://status.lucas04.top/">here</a> for page status information',
      },
    },
  },
});
