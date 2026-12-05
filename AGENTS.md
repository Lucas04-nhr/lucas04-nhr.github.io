# Project Collaboration Guide

This guide applies to the entire repository. Before making changes, read the target files, related configuration, and comparable articles. Follow the project's actual structure and language conventions. Follow the user's preferred language for communication; choose article language according to the user's request and the relevant series.

## Project and Directory Structure

This is Lucas's personal blog, covering bioinformatics course notes, paper discussions, technical notes, and project guides. It uses VuePress 2, Vue 3, TypeScript, Vite, and `vuepress-theme-plume`, with pnpm for dependency management.

| Path | Purpose |
| --- | --- |
| `docs/blog/` | Standalone blog posts; `Archived/` contains historical articles |
| `docs/guide/` | Documentation series, including R courses, the HUST graduation project template, KU master's courses, and StayUp Schedule |
| `docs/tools/` | Tool pages and usage instructions; `README.md` is the tools index |
| `docs/legal/` | Legal and copyright information |
| `docs/README.md` | Site homepage |
| `docs/about.md`, `docs/friends.md`, `docs/shop.md`, `docs/support.md` | Standalone site pages |
| `docs/.vuepress/config.ts` | VuePress, bundler, plugin, and theme feature configuration |
| `docs/.vuepress/plume.config.ts` | Theme appearance, site profile, copyright, and collection/navigation integration |
| `docs/.vuepress/collections.ts`, `docs/.vuepress/navbar.ts` | Content collections, automatic sidebars, and top navigation |
| `docs/.vuepress/series.ts` | Series (cross-collection article groups) and their landing pages under `/series/` |
| `docs/.vuepress/client.ts` | Client registration, layouts, and browser interactions |
| `docs/.vuepress/components/`, `docs/.vuepress/layouts/` | Custom components and page layouts |
| `docs/.vuepress/theme/` | Theme components, utilities, and styles |
| `docs/.vuepress/theme/utils/networkTools/` | Shared network tool logic; `vendor/` holds adapted upstream code |
| `docs/.vuepress/public/` | Static assets, served from the site root |
| `.github/workflows/`, `.github/scripts/` | GitHub Pages deployment and dependency update automation |
| `scripts/lint-frontmatter.mjs` | Frontmatter checks for the rules in "Content Placement and Metadata" |
| `.markdownlint-cli2.jsonc`, `eslint.config.mjs`, `.editorconfig` | Markdown lint rules, site code lint and format rules, and editor defaults |

## Common Commands

Run commands from the repository root. Node.js requirements are defined by `engines` in `package.json` and follow the theme's minimum, currently Node.js 22. CI builds the site and runs the template version check and dependency updates on Node.js 26; the AltStore source update uses Node.js 22. Use the pnpm version specified by `packageManager`.

```sh
pnpm install --frozen-lockfile
pnpm docs:dev
pnpm docs:dev-clean
pnpm docs:build
pnpm docs:preview
pnpm lint
pnpm lint:fm [file.md ...]
pnpm lint:md <file.md|glob ...>
pnpm lint:md:fix <file.md|glob ...>
pnpm lint:code <file|dir ...>
pnpm lint:code:fix <file|dir ...>
```

- Start with `docs:dev`; use `docs:dev-clean` when the development server needs a clean cache.
- `docs:build` clears caches and temporary files and generates `docs/.vuepress/dist`. `docs:preview` serves the existing build output.
- `pnpm vp-update` updates VuePress and the theme. Use it only for upgrade tasks. Keep `package.json` and `pnpm-lock.yaml` synchronized when changing dependencies, and preserve existing `pnpm-workspace.yaml` settings.
- `pnpm lint` runs the three checks below in order and stops at the first failing one. There are no test or typecheck scripts; do not claim to have run checks that are not configured.
- `lint:fm` checks frontmatter: required fields, `createTime` format, permalink format, collection prefix and uniqueness, tag spelling against existing tags, declared series ids, `seriesOrder` consistency, keys from other site generators (such as `date`), and quotes that YAML does not need. Without arguments it checks every page; with file arguments it checks those files against the whole site. Identical `createTime` values are warnings, because pages added in one batch, such as a course's talks, share them; a new page with a warning probably copied a neighbor's time.
- `lint:md` runs markdownlint on the given files or globs; `pnpm lint` passes `"docs/**/*.md"`. Files in `docs/blog/Archived/` and the Markdown syntax demo in `docs/guide/9999. Markdown/` are ignored. It reports, among others, `#` headings in the body, skipped heading levels, code fences without a language, `*` list markers, images without alt text, and in-page links to missing anchors.
- `lint:code` runs ESLint (`@antfu/eslint-config`, double quotes and semicolons) on the given files or directories; `pnpm lint` passes `.`. It skips `vendor/` and `theme/components/VPReaderPopover.vue`, which must stay close to upstream. Markdown, YAML, and JSON files are not linted by ESLint.
- The `:fix` variants rewrite files. Review their changes before keeping them; markdownlint fixes can touch Plume containers and math.

## Theme Agent Skills

`vuepress-theme-plume` ships two agent skills. pnpm links them from the installed theme package into `.agents/skills/` and `.claude/skills/`, as allowed by `permissions` and `skills.dirs` in `pnpm-workspace.yaml`. The links are ignored by Git and follow the installed theme version.

| Skill | Load it before |
| --- | --- |
| `vuepress-plume-config` | Editing `config.ts`, `plume.config.ts`, `collections.ts`, `navbar.ts`, or `series.ts`; enabling or tuning a theme feature (search, comments, watermark, encryption, feed, series, related posts, link preview, reader preferences, bulletin, copyright, asset replacement); or deciding which frontmatter field a feature needs |
| `vuepress-plume-markdown` | Writing or editing any `.md` page that uses Plume syntax beyond plain Markdown: containers, inline syntax, embeds, charts, code block features, Plume Vue components, or frontmatter such as `series` |

- Load the matching skill before the first edit of the task, and load both when a task touches configuration and content, such as enabling a Markdown feature and then using it in an article. Skip them for plain prose edits, typo fixes, and changes to custom components that do not touch theme options.
- Treat the skills as references for option names, defaults, and syntax. Open only the `references/` or `resources/` files the task needs, and copy option and container names verbatim instead of guessing.
- This file takes precedence over the skills. In particular, the config skill asks for `pnpm docs:build` before finishing; follow "Verification and Delivery" below instead and build only when verification is authorized. Its "one option, one place" and "prefer `plume.config.ts`" rules match this repository's practice.
- Before using syntax a skill marks as off by default (for example `annotation`, `abbr`, `timeline`, `field`), check `markdown` in `config.ts`. If the feature is off, ask before enabling it rather than enabling it as a side effect of an article edit.
- The installed theme is the source of truth, not any version number written in a skill. Read the version from `node_modules/vuepress-theme-plume/package.json` (the `vuepress-theme-plume` entry in `package.json` is the declared one). Ignore version statements inside the skills, including the rule that options a skill does not list must be treated as non-existent: an option missing from a skill may exist in the installed version. Check `node_modules/vuepress-theme-plume/dist/shared/index.d.ts` for options, defaults, and frontmatter fields; when it disagrees with a skill, follow the type definitions and mention the difference in the report. Do not write a specific theme version into this file, comments, or config.
- Do not edit, copy, or commit the linked skill files. They are replaced on every install. Put project-specific rules in this file instead.

## Content Placement and Metadata

- Place standalone articles in `docs/blog/`. Place related courses, tutorials, and project documentation in the appropriate series under `docs/guide/`. Tool documentation belongs in `docs/tools/`.
- Prefer short, descriptive English kebab-case filenames for new posts, following `bsa-pairwise-alignment.md`, `advbinf-em-algo.md`, and `paper-sharing-20260414.md`. Preserve existing numeric prefixes, spaces, and naming conventions in documentation series. Quote paths containing spaces in shell commands.
- Do not rename historical files, relocate `Archived/`, or renumber an entire series solely to standardize naming.
- Use YAML frontmatter at the top of Markdown files. New posts normally include `title`, `createTime`, `permalink`, `excerpt`, and `tags`. For series documents, follow neighboring pages for at least the title, creation time, and permalink.
- Format `createTime` as `YYYY/MM/DD HH:mm:ss`. Preserve existing creation times. For new articles, use the actual creation time or a user-provided time rather than copying a neighboring article's timestamp.
- Write a concise `excerpt` describing the topic and scope in the article's language. Avoid promotional wording. Reuse existing tag names and capitalization, such as `KU`, `Advanced Bioinformatics`, and `Paper Sharing`; add tags only when the content warrants them.
- Treat existing `permalink` values as stable public addresses, independent of titles or filenames. Historical posts use `/blog/` prefix; preserve both conventions for existing pages. Prefer `/blog/<slug>/` for new standalone posts and check for duplicate links before writing one.
- Collection configuration requires guide links to start with `/docs/`, tool links with `/tools/`, and legal links with `/legal/`; otherwise sidebars may not match. Old `/tool/` links redirect to `/tools/` through a router guard in `client.ts`; keep it. Update `collections.ts` or `navbar.ts` when adding a collection or navigation entry. Ordinary new articles generally need no configuration changes.
- Series group articles by course or topic without changing their permalinks. When a new post belongs to an existing series in `series.ts`, add `series: <id>` to its frontmatter. Series sort by `createTime` unless every chapter sets `seriesOrder`, so do not add `seriesOrder` to only part of a series. `autoCreate` is off: a new series id must be declared in `series.ts` with a title and description, and only when at least two related posts exist or the course is ongoing. A page belongs to at most one series. Do not add password-protected pages to a series.
- Do not copy `password`, `copyright: false`, `comment: false`, or other special states from neighboring posts as template defaults. Preserve existing access and comment settings. Do not move protected content to public pages or copy passwords into documentation, logs, or new posts.
- Currently, `preview: true` adds a PREVIEW watermark and disables comments when `watermark` is unspecified. This is a display setting, not an access restriction.

## Writing Style

### Shared Principles

- Read two or three articles from the same series or content type before writing. Prefer recent original course notes over archived or republished material. Respect each article's language; the site's default `en-US` locale does not imply that Chinese content should be translated.
- Use a clear study-note style that directly explains concepts, conditions, and applications. Avoid exaggerated wording, generic introductions, and repeated summaries. Do not imitate typos, duplicated paragraphs, or unverified claims in older articles.
- Body content usually starts with `##`, with `###` and `####` for details; the page title comes from frontmatter. The theme outline displays heading levels two through four, so organize the main content within those levels.
- Give important new sections explicit English anchors where useful, such as `## Expectation {#expectation}`. Prefer kebab-case for new anchors and avoid duplicates within a page. Preserve existing anchors to keep external references working.
- Mark concepts with `**term**` and highlight a few key conclusions with `==key conclusion==` or `==**key conclusion**==`. Avoid highlighting entire paragraphs or using bold throughout the page.
- Use lists for parallel points and procedures, and tables for comparing algorithms, parameters, or results. Keep explanations and arguments in coherent paragraphs.
- Introduce full technical names and abbreviations where needed. Chinese articles may include English terminology. Keep notation, terminology, units, and capitalization consistent throughout.
- Do not invent author experiences, experimental results, command output, paper details, or citations. Distinguish published findings, course material, and the author's own explanations. State limitations when evidence is missing.

### Course and Algorithm Notes

Use `docs/blog/advbinf-em-algo.md` and `docs/blog/bsa-pairwise-alignment.md` as references. Recent KU course notes are mainly in English. A useful progression is basic concepts and applicability, methods or derivations, examples and interpretation, then complexity or limitations. Adapt this structure to the topic rather than filling a rigid template.

- Explain model assumptions, variables, and algorithm objectives before presenting equations. Follow derivations with intuitive explanations and concrete examples where useful.
- Use `$...$` for inline mathematics and `$$` blocks for display equations. The current renderer is KaTeX. Keep math environments complete and check subscripts, superscripts, matrices, recurrence boundaries, probability conditions, and complexity claims for consistency.
- Label code fences with the actual language, such as `r`, `python`, `bash`, or `text`. Separate command output from executable code. Do not present invented output as a verified result.
- For documentation series, also read the containing directory's `README.md` and neighboring pages. Preserve course or lecture context and links to original slides, Rmd files, or other source materials.

### Paper Discussions

Follow the source presentation in `docs/blog/paper-sharing-20260414.md`. Cover the original paper, background, methods, main results, discussion, and limitations as appropriate. Verify statistics, dates, figure numbers, and findings against their sources. Preserve confidence intervals and qualifications rather than turning inferences into established facts.

Use `<LinkCard>` for original-paper links where helpful. Give figures meaningful descriptions and retain their corresponding numbers. For republished or translated articles, distinguish the original paper from the secondary source and retain attribution. Never label republished text as original work.

### Technical Notes and Project Guides

Explain the problem or goal, applicable environment, concrete steps, verification method, and relevant caveats. Use `::: steps`, code blocks, and admonitions where useful. Some technical articles, such as `apfs-volume.md`, are republished; preserve their source status when borrowing their structure. Explain the actual effects of commands involving data deletion, disk operations, or similar changes.

## Markdown and Assets

- This project uses Plume's extended Markdown. See `docs/guide/9999. Markdown/markdown-example.md` for syntax examples and `docs/.vuepress/config.ts` for enabled features.
- Use `::: note`, `::: tip`, `::: warning`, `::: steps`, collapsible containers, `<LinkCard>`, Mermaid, and registered Vue components as needed. Follow existing repository examples, close containers, fences, and component tags properly, and avoid adding dependencies for ordinary articles.
- Reference files in `docs/.vuepress/public/` using site-root paths, such as `/assets/<filename>`. Preserve existing asset URLs on `pic.lucas04.top`, `static.lucas04.top`, and other hosts. Do not invent upload URLs.
- Prefer stable `permalink` values for internal page links and verify anchors when linking to sections. Provide meaningful image alt text and retain source information for republished figures.
- Asset URL replacement is enabled in the theme configuration. Check `replaceAssets` and build output when migrating assets rather than replacing existing URLs indiscriminately.
- Article content is licensed under CC BY-NC-SA 4.0, which is the theme default and is defined in `LICENSE-CONTENT`. All code and software by Lucas is licensed under AGPLv3, defined in `LICENSE`. Third-party code keeps its own license. Preserve article-specific copyright notices and exceptions.

## Site Code Changes

- Make the smallest necessary changes within existing component, layout, utility, or style directories. Follow the target file's formatting, naming, and import conventions without reformatting unrelated files.
- Settings in `plume.config.ts` override matching settings in `config.ts`. Confirm which file owns a setting and avoid duplicating it. Maintain the existing division between feature configuration requiring a restart and theme configuration supporting hot updates.
- Theme components are overridden through `alias` in `config.ts`, with the local copy in `theme/components/`. Currently `VPReaderPopover.vue` is overridden to show an iconify icon through `VPIcon` and to match the hover style of the other navbar items (brand color, no background). Keep each copy identical to upstream except the changes listed in its header comment, use theme icons through `VPIcon` instead of inline SVG. pnpm only resolves packages the project declares, so a copied component cannot import the theme's own dependencies or relative paths: switch relative imports to package entry points such as `vuepress-theme-plume/composables`, and either declare a needed package in `package.json` with the theme's version range or drop an import the theme already loads globally, noting the choice in the header comment. After a theme upgrade, compare the copy with the installed component and sync it.
- Site colors live in `theme/styles/custom_color.css`, with a light and a dark value for each token and the contrast rule noted beside it. The brand colors offered in reader preferences (`readerPreferences.brand` in `plume.config.ts`) point to the `--palette-*` tokens there, and their swatches use the matching `--mark-*` macaron colors. To add or change a brand palette, define both modes in `custom_color.css`, keep `-1` and `-2` at 4.5:1 or more against the page and sidebar backgrounds, and reference the tokens through `var()` instead of hard-coded colors in the config.
- Keep browser APIs inside client lifecycle hooks or existing environment guards. Avoid directly accessing `window`, `document`, storage, or observers during SSR. Clean up new listeners and observers on unmount and account for repeated route entry.
- For interaction changes, check light and dark themes, mobile viewports, and route transitions. Read the corresponding logic in `theme/utils/` before changing language switching, URL parameters, or user preferences.
- Do not commit generated directories such as `node_modules/`, `.temp/`, `.cache/`, or `dist/`, or edit build output directly.

## Network Tools

The network tools use the Cloudflare Worker at `ip.lucas04.top`, whose source is in the separate `ip-test` repository. Read that repository's `README.md` before using or changing an endpoint.

- Give each tool its own page at `docs/tools/<slug>.md` with the permalink `/tools/<slug>/`, and its own component in `docs/.vuepress/components/`. Do not combine tools on one page.
- When adding or removing a tool, update its async registration in `docs/.vuepress/client.ts` and its `<LinkCard>` under Network Tools in `docs/tools/README.md`.
- Build tool interfaces on `networkToolShell.vue`, which holds the shared layout, colors, and dark theme styles.
- Start each tool when its page opens, and use the shell's `progressRange` estimate for its progress bar. Say on the tool's page which services see the visitor's IP address or input and how much data it may use, and do not persist results or fingerprints.
- Keep files in `vendor/` close to upstream. Tool pages don't need to credit upstream in their notes, but keep the `LICENSE` notice, and record each local change and synced commit in `vendor/README.md`. Point upstream `1ms.dog` or same-origin paths at `ip.lucas04.top` or another domain the site controls.
- `/tools/connection-info/` was retired and redirects to `/tools/who-are-you/` through a router guard in `client.ts`. Keep that redirect so existing links work.

## Verification and Delivery

- Perform verification of any kind only when the user explicitly requests it or explicitly agrees after being asked. An instruction to edit files does not authorize verification. The one exception is read-only lint, described in the next item.
- After editing articles or site code, run the read-only lint scripts on the files the task changed, without asking: `pnpm lint:fm <files>` and `pnpm lint:md <files>` for Markdown, `pnpm lint:code <files>` for site code. Fix reported problems in lines the task wrote by editing them by hand. Report problems in lines the task did not touch instead of fixing them. This exception does not cover the `:fix` scripts, full-site `pnpm lint`, builds, servers, browser inspection, or `git diff --check`; those still need authorization. This applies to status and diff checks, `git diff --check`, content and path validation, tests, type checks, local builds such as `pnpm docs:build`, and browser inspection. There is no exemption for local builds. Read files as needed to make the requested edits, and preserve the user's existing changes.
- For repository documentation changes such as this file, when verification is authorized, verify content, paths, commands, and `git diff --check`. A full site build is unnecessary.
- After changing articles or site code, run `pnpm docs:build` only when build verification is explicitly authorized. Inspect build errors and new or affected warnings within that authorized scope. Report environmental limitations honestly if the build cannot finish; do not claim it passed.
- Do not start a local development or preview server to connect a browser and inspect page appearance or interactions without the user's explicit permission for that verification.
- For changes to equations, containers, Vue components, assets, or styles, inspect affected pages through the development server or build preview only when that browser verification and starting the local server are explicitly authorized. Otherwise, report browser verification as unperformed. A successful build alone does not confirm correct formula rendering, remote images, or interactions.
- VuePress automatically fills in titles and creation times. After an authorized server start or build, check for unrelated Markdown changes only when such checks are also authorized. Handle only changes introduced by the task and preserve user edits.
- Report what changed, which authorized checks ran, and what remains unverified. If no verification was authorized, state that none was performed.
- Pushing to `main` currently triggers deployment. The workflow runs `lint:fm`, `lint:md`, and `lint:code` first and deploys only if all three pass; otherwise it sends a ServerChan push naming the failed checks. Keep commits, pushes, publishing, and dependency upgrades within the user's requested scope; completing a local edit does not itself authorize deployment.
- When the user explicitly asks Codex/Claude Code to push changes, include `Co-authored-by: Codex <noreply@openai.com>` or `Co-authored-by: Claude <noreply@anthropic.com>` in the commits created for that push by default, unless the user requests otherwise.

## Commit Conventions

- Follow the Conventional Commits format: `<type>(<scope>): <description>`
- Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`
- Write the description in English, starting with a lowercase letter, in the imperative mood, with no trailing period
- Keep the subject line concise (ideally under 72 characters)
- Use the optional scope to indicate the affected area, e.g. `ci`, `deps`, `docs`
- Example: `chore(ci): update style`
