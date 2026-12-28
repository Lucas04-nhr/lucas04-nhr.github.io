const SHORT_LINK_HOST = "go.lucas04.top";
const UTM_SOURCE = "blog";

let trackingInstalled = false;

const tagShortLink = (event: Event) => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const link = event.target.closest<HTMLAnchorElement>("a[href]");
  if (!link || link.hostname !== SHORT_LINK_HOST) {
    return;
  }

  const url = new URL(link.href);
  if (url.searchParams.has("utm_source")) {
    return;
  }

  url.searchParams.set("utm_source", UTM_SOURCE);
  link.href = url.href;
};

/**
 * Add `utm_source=blog` to short links just before the browser uses them.
 * Delegation covers Markdown, theme, and dynamically rendered links alike, and
 * leaving the rendered HTML untouched avoids hydration mismatches.
 */
export const installShortLinkTracking = () => {
  if (typeof document === "undefined" || trackingInstalled) {
    return;
  }

  trackingInstalled = true;
  // `click` includes keyboard activation; the others cover opening in a new
  // tab, copying the address, and dragging the link.
  for (const type of ["pointerdown", "click", "auxclick", "contextmenu"]) {
    document.addEventListener(type, tagShortLink, true);
  }
};
