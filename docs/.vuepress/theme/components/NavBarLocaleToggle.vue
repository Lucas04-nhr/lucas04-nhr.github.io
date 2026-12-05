<script setup lang="ts">
import type { LocaleScriptPreference } from "../utils/localeScriptPreference";
import { onMounted, onUnmounted, ref } from "vue";
import {
  applyAndPersistScriptPreference,
  applyScriptPreferenceToDocument,
  initializeScriptPreference,

} from "../utils/localeScriptPreference";

const props = defineProps<{
  placement: "desktop" | "mobile";
}>();

const current = ref<"simplified" | "traditional">("simplified");
const root = ref<HTMLElement | null>(null);
const isMobile = ref(false);
const mobileBreakpoint = 768;

const applyScriptPreference = (preference: LocaleScriptPreference) => {
  current.value = preference;
  applyAndPersistScriptPreference(preference);
};

const setTraditional = (t: boolean) => {
  if (t) {
    applyScriptPreference("traditional");
  }
  else {
    applyScriptPreference("simplified");
  }
};

const syncVisibility = () => {
  const visible
    = props.placement === "desktop" ? !isMobile.value : isMobile.value;

  if (root.value) {
    root.value.style.display = visible ? "inline-flex" : "none";
  }
};

const updateDeviceState = () => {
  if (typeof window === "undefined") {
    return;
  }

  isMobile.value = window.innerWidth < mobileBreakpoint;
  syncVisibility();
};

onMounted(() => {
  updateDeviceState();
  window.addEventListener("resize", updateDeviceState);

  const saved = initializeScriptPreference();
  current.value = saved;
  applyScriptPreferenceToDocument(saved);
});

onUnmounted(() => {
  if (typeof window !== "undefined") {
    window.removeEventListener("resize", updateDeviceState);
  }
});
</script>

<template>
  <div
    ref="root"
    class="nav-bar-locale-toggle" :class="[`locale-toggle-${props.placement}`]"
    aria-hidden="false"
  >
    <button
      class="nav-toggle-btn" :class="[{ active: current === 'simplified' }]"
      title="切换到简"
      @click.prevent="setTraditional(false)"
    >
      简
    </button>

    <span class="locale-toggle-divider" aria-hidden="true" />

    <button
      class="nav-toggle-btn" :class="[{ active: current === 'traditional' }]"
      title="切换到繁"
      @click.prevent="setTraditional(true)"
    >
      繁
    </button>
  </div>
</template>

<style scoped>
.nav-bar-locale-toggle {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding-left: 12px;
  margin-left: 12px;
  border-left: 1px solid var(--vp-c-divider);
}

.locale-toggle-desktop {
  .locale-toggle-divider {
    display: none;
  }

  .nav-toggle-btn.active {
    background: transparent;
    color: var(--vp-c-brand-1);
  }
}

.locale-toggle-mobile {
  width: 100%;
  margin: 8px 0;
  padding: 0;
  border-left: 0;
  justify-content: center;
  align-items: center;
  gap: 0;
}

.locale-toggle-mobile .nav-toggle-btn {
  flex: 0 0 auto;
  padding: 10px;
  font-size: 0.92rem;
  line-height: 1;
  border: 0;
  background: transparent;
}

.locale-toggle-divider {
  width: 1px;
  height: 1.15em;
  margin: 0;
  align-self: center;
  background: var(--vp-c-divider);
}

.locale-toggle-mobile .nav-toggle-btn.active {
  background: transparent;
  color: var(--vp-c-brand-1);
}

.nav-toggle-btn {
  appearance: none;
  background: transparent;
  border: 1px solid transparent;
  color: inherit;
  padding: 4px 6px;
  font-size: 0.85rem;
  cursor: pointer;
  border-radius: var(--radius-sm);
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease,
    color 0.2s ease;
}
.nav-toggle-btn.active {
  background-color: rgba(0, 0, 0, 0.06);
}
</style>
