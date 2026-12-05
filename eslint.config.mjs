// ESLint for site code only (.vue / .ts / .mjs). Markdown articles are checked by
// markdownlint (`.markdownlint-cli2.jsonc`) and `scripts/lint-frontmatter.mjs`.
import antfu from "@antfu/eslint-config";

export default antfu(
  {
    type: "app",
    vue: true,
    typescript: true,
    lessOpinionated: true,
    // Match the style most existing files already use.
    stylistic: {
      indent: 2,
      quotes: "double",
      semi: true,
    },
    // Articles, workspace YAML, and JSON files are out of scope.
    markdown: false,
    yaml: false,
    jsonc: false,
    toml: false,
    pnpm: false,
    test: false,
    ignores: [
      "docs/.vuepress/.temp/**",
      "docs/.vuepress/.cache/**",
      "docs/.vuepress/dist/**",
      "docs/.vuepress/public/**",
      // Adapted upstream code: keep close to upstream, see vendor/README.md.
      "docs/.vuepress/theme/utils/networkTools/vendor/**",
      // Theme component copy: keep identical to upstream except listed changes.
      "docs/.vuepress/theme/components/VPReaderPopover.vue",
      ".agents/**",
      ".claude/**",
    ],
  },
  {
    rules: {
      // Debug logging is controlled at runtime by debugPreference.ts.
      "no-console": "off",
      // VuePress config files read process.env directly.
      "node/prefer-global/process": "off",
      // Setup scripts define computed values and handlers before the refs they
      // read; they only run later, so the order is safe.
      "ts/no-use-before-define": "off",
    },
  },
  {
    // `<template #not-found>` fills the theme layout slot.
    files: ["docs/.vuepress/layouts/NotFound.vue"],
    rules: { "vue/valid-attribute-name": "off" },
  },
  {
    // Renderless component: it only runs URL handlers on route changes.
    files: ["docs/.vuepress/theme/components/UrlQueryStateDecoder.vue"],
    rules: { "vue/valid-template-root": "off" },
  },
);
