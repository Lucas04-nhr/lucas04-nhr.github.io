import type { IpSignal } from "./theme/utils/chinaMainlandUserDetection";
import { defineAsyncComponent, h, onMounted } from "vue";
import { Layout, NotFound } from "vuepress-theme-plume/client";
import NpmBadge from "vuepress-theme-plume/features/NpmBadge.vue";
import NpmBadgeGroup from "vuepress-theme-plume/features/NpmBadgeGroup.vue";
import PageContextMenu from "vuepress-theme-plume/features/PageContextMenu.vue";
import RepoCard from "vuepress-theme-plume/features/RepoCard.vue";
import Swiper from "vuepress-theme-plume/features/Swiper.vue";
import { defineClientConfig, resolveRoute } from "vuepress/client";
import ChinaMainlandUserCheck from "./components/chinaMainlandUserCheck.vue";
import CustomAside from "./components/customAside.vue";
import CustomNotFound from "./components/customNotFound.vue";
import { applyPanguSpacingToDOM } from "./components/customPango.vue";
import ResponsiveImage from "./components/customResponseImage.vue";
import GachaItemQueryDemo from "./components/gachaItemQueryDemo.vue";
import GachaManager from "./components/gachaManager.vue";
import AlgoliaAiAssistant from "./theme/components/AlgoliaAiAssistant.vue";
import ContentInteractionPreferenceSync from "./theme/components/ContentInteractionPreferenceSync";
import NavBarLocaleToggle from "./theme/components/NavBarLocaleToggle.vue";
import UrlQueryStateDecoder from "./theme/components/UrlQueryStateDecoder.vue";
import { initializeAiAssistantPreference } from "./theme/utils/aiAssistantPreference";
import {
  detectBrowserSignals,
  detectInternalMainlandRule,
  fetchIpSignal,
  initializeInternalRuleBypassPreference,

  shouldTreatAsMainlandUser,
} from "./theme/utils/chinaMainlandUserDetection";
import { installContentInteractionGuards } from "./theme/utils/contentInteractionPreference";
import { initializeDebugPreference } from "./theme/utils/debugPreference";
import { initializeScriptPreference } from "./theme/utils/localeScriptPreference";
import { initializeMathFontPreference } from "./theme/utils/mathFontPreference";
import { installShortLinkTracking } from "./theme/utils/shortLinkTracking";
import { initializeThemeAppearancePreference } from "./theme/utils/themeAppearancePreference";
// import CustomComponent from './theme/components/Custom.vue'
import "./theme/styles/fonts_body.css";
import "./theme/styles/fonts_math.css";
import "./theme/styles/custom_color.css";
import "./theme/styles/content_interaction.css";
import "./theme/styles/anti_debug.css";
import "./theme/styles/docsearch.css";
import "./theme/styles/print.css";

// The network tools carry large probe lists, so only their own pages load them.
// A blocked script would otherwise leave the page empty, so say why it didn't load.
const NetworkToolLoadError = {
  props: ["error"],
  render(this: { error?: Error }) {
    return h(
      "p",
      `This tool failed to load: ${this.error?.message ?? "unknown error"}. A browser extension or network rule may be blocking it.`,
    );
  },
};
const lazyNetworkTool = (loader: () => Promise<any>) =>
  defineAsyncComponent({ loader, errorComponent: NetworkToolLoadError });

const SpeedTest = lazyNetworkTool(() => import("./components/speedTest.vue"));
const EgressLens = lazyNetworkTool(() => import("./components/egressLens.vue"));
const WhoAreYou = lazyNetworkTool(() => import("./components/whoAreYou.vue"));
const UnlockCheck = lazyNetworkTool(() => import("./components/unlockCheck.vue"));
const CdnRadar = lazyNetworkTool(() => import("./components/cdnRadar.vue"));
const DnsTest = lazyNetworkTool(() => import("./components/dnsTest.vue"));
const Ipv6Test = lazyNetworkTool(() => import("./components/ipv6Test.vue"));

export default defineClientConfig({
  setup() {
    onMounted(() => {
      setTimeout(() => {
        interface WatermarkInstance {
          changeOptions: (
            options: Record<string, never>,
            mode: "append",
          ) => Promise<void>;
        }
        type WatermarkRoot = HTMLElement & {
          __WATERMARK__INSTANCE__?: WatermarkInstance;
        };

        const watermarkRoot = Array.from(document.body.children).find(
          element => "__WATERMARK__INSTANCE__" in element,
        ) as WatermarkRoot | undefined;

        // Plume updates the parent while watermark-js-plus is still creating
        // its first grid canvas. Redraw once so hard refreshes are not blank.
        void watermarkRoot?.__WATERMARK__INSTANCE__?.changeOptions(
          {},
          "append",
        );
      }, 0);
    });
  },

  layouts: {
    Layout: h(Layout, null, {
      "layout-top": () => h(ContentInteractionPreferenceSync),
      "layout-bottom": () => h(AlgoliaAiAssistant),
      "doc-title-after": () => h(PageContextMenu),
      "aside-outline-after": () => h(CustomAside),
      "nav-bar-content-after": () => [
        h(UrlQueryStateDecoder),
        h(NavBarLocaleToggle, { placement: "desktop" }),
      ],
      "nav-screen-menu-after": () =>
        h(NavBarLocaleToggle, { placement: "mobile" }),
    }),

    NotFound: () =>
      h(NotFound, null, {
        "not-found": () => h(CustomNotFound),
      }),
  },

  enhance({ app, router }) {
    // Connection Info was replaced by Who Are You; keep its old links working.
    router.beforeEach((to) => {
      if (to.path.replace(/\/?$/, "/") !== "/tools/connection-info/") {
        return;
      }

      return {
        path: "/tools/who-are-you/",
        query: to.query,
        hash: to.hash,
        replace: true,
      };
    });

    // Tool pages moved from `/tool/` to `/tools/`; keep the old links working.
    router.beforeEach((to) => {
      if (!to.path.startsWith("/tool/")) {
        return;
      }

      return {
        path: to.path.replace(/^\/tool\//, "/tools/"),
        query: to.query,
        hash: to.hash,
        replace: true,
      };
    });

    // Keep external links to old underscore-based permalinks working.
    router.beforeEach((to) => {
      if (!to.path.includes("_")) {
        return;
      }

      const resolvePage = (path: string) => {
        const route = resolveRoute(path);
        return route.notFound && !path.endsWith("/")
          ? resolveRoute(`${path}/`)
          : route;
      };
      if (!resolvePage(to.path).notFound) {
        return;
      }

      const target = resolvePage(to.path.replace(/_/g, "-"));
      if (target.notFound) {
        return;
      }

      return { path: target.path, query: to.query, hash: to.hash, replace: true };
    });

    initializeScriptPreference();
    initializeThemeAppearancePreference();
    initializeInternalRuleBypassPreference();
    installShortLinkTracking();
    installContentInteractionGuards();
    initializeDebugPreference();
    initializeAiAssistantPreference();
    initializeMathFontPreference();

    // built-in components
    app.component("RepoCard", RepoCard);
    app.component("NpmBadge", NpmBadge);
    app.component("NpmBadgeGroup", NpmBadgeGroup);
    app.component("Swiper", Swiper); // you should install `swiper`

    // your custom components
    app.component("ResponsiveImage", ResponsiveImage);
    app.component("GachaManager", GachaManager);
    app.component("GachaItemQueryDemo", GachaItemQueryDemo);
    app.component("ChinaMainlandUserCheck", ChinaMainlandUserCheck);
    app.component("SpeedTest", SpeedTest);
    app.component("EgressLens", EgressLens);
    app.component("WhoAreYou", WhoAreYou);
    app.component("UnlockCheck", UnlockCheck);
    app.component("CdnRadar", CdnRadar);
    app.component("DnsTest", DnsTest);
    app.component("Ipv6Test", Ipv6Test);
    app.component("NavBarLocaleToggle", NavBarLocaleToggle);
    app.component("UrlQueryStateDecoder", UrlQueryStateDecoder);
    // app.component('CustomComponent', CustomComponent)

    // Replace encrypted page lock icon with custom image
    if (typeof window !== "undefined" && typeof document !== "undefined") {
      const replaceLockIcon = () => {
        const lockIcon = document.querySelector(
          "span.vpi-lock.icon-lock-head",
        ) as HTMLElement | null;
        if (lockIcon && !(lockIcon as any).dataset.replaced) {
          const img = document.createElement("img");
          img.src = "https://static.lucas04.top/Forbidden.png";
          img.alt = "Encrypted";
          img.title = "Forbidden";
          img.style.display = "inline";
          img.style.height = "120px";
          img.style.verticalAlign = "middle";
          lockIcon.replaceWith(img);
        }
      };

      // Replace on router navigation
      router.afterEach(() => {
        setTimeout(replaceLockIcon, 100);
      });

      // Replace on initial load
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", replaceLockIcon);
      }
      else {
        replaceLockIcon();
      }
    }

    // Apply Pangu spacing on page content update
    if (typeof window !== "undefined" && typeof document !== "undefined") {
      // Apply on router navigation
      router.afterEach(() => {
        // Use setTimeout to ensure DOM is updated
        setTimeout(() => {
          applyPanguSpacingToDOM(".vp-doc");
        }, 100);
      });

      // Also apply on initial load
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
          setTimeout(() => {
            applyPanguSpacingToDOM(".vp-doc");
          }, 100);
        });
      }
      else {
        setTimeout(() => {
          applyPanguSpacingToDOM(".vp-doc");
        }, 100);
      }
    }

    // Detect visitor region to conditionally display beian info.
    if (typeof window !== "undefined" && typeof document !== "undefined") {
      let mainlandUserDetectionPromise: Promise<boolean> | null = null;
      let beianDisplayLogged = false;

      const detectMainlandUserForBeian = () => {
        if (mainlandUserDetectionPromise) {
          return mainlandUserDetectionPromise;
        }

        console.log("Attempting to detect visitor region for beian display...");
        mainlandUserDetectionPromise = (async () => {
          const browserSignals = detectBrowserSignals();
          let ipSignal: IpSignal | null = null;
          const internalRuleSignal = await detectInternalMainlandRule();

          try {
            ipSignal = await fetchIpSignal();
          }
          catch (e) {
            console.log("Failed to detect visitor IP region:", e);
            // silently ignore errors (network, rate limit, CORS, ...)
          }

          return shouldTreatAsMainlandUser(
            ipSignal,
            browserSignals,
            internalRuleSignal,
          );
        })();

        return mainlandUserDetectionPromise;
      };

      const applyBeianVisibility = () => {
        void detectMainlandUserForBeian().then((isMainlandUser) => {
          const beianEls = document.querySelectorAll("#beian-cn");

          beianEls.forEach((el) => {
            (el as HTMLElement).style.display = isMainlandUser
              ? "inline"
              : "none";
          });

          if (isMainlandUser && beianEls.length > 0 && !beianDisplayLogged) {
            beianDisplayLogged = true;
            console.log(
              "Visitor is treated as mainland China user, displaying beian info.",
            );
          }
        });
      };

      const applyBeianVisibilitySoon = () => {
        setTimeout(applyBeianVisibility, 100);
      };

      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", applyBeianVisibility);
      }
      else {
        applyBeianVisibility();
      }

      router.afterEach(applyBeianVisibilitySoon);

      const beianObserver = new MutationObserver(applyBeianVisibility);
      beianObserver.observe(document.body, {
        childList: true,
        subtree: true,
      });
    }

    // Hide footer on home page (vp-content.is-home) to avoid layout shift (only run in browser)
    if (typeof window !== "undefined" && typeof document !== "undefined") {
      const hideHomeFooter = () => {
        const isHome = Boolean(document.querySelector(".vp-content.is-home"));
        document.querySelectorAll(".vp-footer").forEach((el) => {
          (el as HTMLElement).style.display = isHome ? "none" : "";
        });
      };

      hideHomeFooter();
      const footerObserver = new MutationObserver(hideHomeFooter);
      footerObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class"],
      });

      // Handle theme switching for picture elements with data-theme attribute
      const updatePictureElements = () => {
        const isDark = document.documentElement.classList.contains("dark");
        document.querySelectorAll("picture[data-theme]").forEach((picture) => {
          const img = picture.querySelector("img");
          if (!img) {
            return;
          }

          const sources = picture.querySelectorAll("source");
          sources.forEach((source) => {
            const srcsetKey = source.getAttribute("data-srcset-key");
            const dataSrcset = source.getAttribute("data-srcset");

            if (srcsetKey && dataSrcset) {
              // Set srcset for the current theme
              if (
                (isDark && srcsetKey === "dark")
                || (!isDark && srcsetKey === "light")
              ) {
                source.setAttribute("srcset", dataSrcset);
                // Also update the img src as fallback
                img.setAttribute("src", dataSrcset);
              }
              else {
                source.removeAttribute("srcset");
              }
            }
          });

          // Force browser to reload the image
          if (img.complete) {
            img.style.opacity = "0";
            setTimeout(() => {
              img.style.opacity = "1";
            }, 10);
          }
        });
      };

      // Update on initial load
      updatePictureElements();

      // Observe theme changes on html element
      const themeObserver = new MutationObserver(() => {
        updatePictureElements();
      });

      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
    }

    // Ensure back-to-top button stays within viewport bounds
    if (typeof window !== "undefined" && typeof document !== "undefined") {
      const ensureBackToTopInBounds = () => {
        const backToTopBtn = document.querySelector(
          ".vp-back-to-top",
        ) as HTMLElement | null;
        if (!backToTopBtn) {
          return;
        }

        const rect = backToTopBtn.getBoundingClientRect();
        const padding = 16; // padding from edge
        let adjusted = false;

        // Check if element exceeds right edge
        if (rect.right > window.innerWidth) {
          backToTopBtn.style.right = `${padding}px`;
          adjusted = true;
        }

        // Check if element exceeds bottom edge
        if (rect.bottom > window.innerHeight) {
          backToTopBtn.style.bottom = `${padding}px`;
          adjusted = true;
        }

        // Reset if within bounds
        if (!adjusted) {
          backToTopBtn.style.right = "";
          backToTopBtn.style.bottom = "";
        }
      };

      // Run on initial load
      setTimeout(ensureBackToTopInBounds, 100);

      // Watch for DOM changes
      const backToTopObserver = new MutationObserver(ensureBackToTopInBounds);
      backToTopObserver.observe(document.body, {
        childList: true,
        subtree: true,
      });

      // Watch for window resize
      window.addEventListener("resize", ensureBackToTopInBounds);

      // Watch for route changes
      router.afterEach(() => {
        setTimeout(ensureBackToTopInBounds, 100);
      });
    }
  },
});
