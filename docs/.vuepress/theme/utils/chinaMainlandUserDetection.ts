export type DetectionState = boolean | null;

export interface IpApiResponse {
  ip?: {
    address?: string;
    version?: number;
    source?: string;
  };
  geo?: {
    continentCode?: string;
    countryCode?: string;
    isEU?: boolean;
    region?: {
      name?: string;
      code?: string;
    };
    city?: string;
    postalCode?: string;
    metroCode?: string;
    coordinates?: {
      latitude?: number;
      longitude?: number;
    };
    timezone?: string;
  };
  network?: {
    asn?: string | number;
    asOrganization?: string;
    connection?: {
      transport?: string;
      rttMs?: number;
      deliveryRateBps?: number;
    };
  };
  headers?: {
    values?: Record<string, string | number | boolean | null | undefined>;
  };
}

export interface BrowserSignal {
  id: "language" | "timezone" | "emoji" | "font";
  label: string;
  result: DetectionState;
  value: string;
  detail: string;
  matches?: string[];
}

export interface IpSignal {
  result: DetectionState;
  value: string;
  detail: string;
  ipAddress?: string;
  asn?: string;
  country?: string;
  data: IpApiResponse | null;
}

export interface InternalMainlandRuleSignal {
  id: "internal-rule-check-result";
  result: DetectionState;
  bypassed: boolean;
  detail: string;
}

export type MainlandVerdictKind
  = | "mainland"
    | "suspected-mainland"
    | "non-mainland";

export interface MainlandVerdict {
  kind: MainlandVerdictKind;
  title: string;
  summary: string;
}

export const IP_API_URL = "https://ip.lucas04.top";

// Google's empty connectivity endpoint: blocked in the Chinese mainland and reachable almost everywhere else.
export const INTERNAL_CONNECTIVITY_CHECK_URL
  = "https://www.google.com/generate_204";

const INTERNAL_RULE_BYPASS_COOKIE = "internalBypass";
const LEGACY_INTERNAL_RULE_BYPASS_COOKIE = "internal-rule-bypass";
const INTERNAL_RULE_BYPASS_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

const mainlandLanguagePattern = /^zh(?:-Hans)?(?:-CN)?$/i;

const mainlandTimeZones = new Set([
  "Asia/Shanghai",
  "Asia/Chongqing",
  "Asia/Harbin",
  "Asia/Urumqi",
  "Asia/Kashgar",
  "Asia/Beijing",
  "PRC",
]);

const chineseFonts = [
  "DengXian",
  "FangSong",
  "方正小标宋简体",
  "小标宋体",
  "仿宋_GB2312",
  "HarmonyOS Sans",
  "Alibaba PuHuiTi",
  "Smiley Sans",
];

const isBrowser = () =>
  typeof window !== "undefined" && typeof document !== "undefined";

const writeCookie = (name: string, value: string, maxAge: number) => {
  if (!isBrowser()) {
    return;
  }

  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
};

const readCookie = (name: string): string | null => {
  if (!isBrowser()) {
    return null;
  }

  const prefix = `${name}=`;
  const cookie = document.cookie
    .split(";")
    .map(item => item.trim())
    .find(item => item.startsWith(prefix));

  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : null;
};

const deleteCookie = (name: string) => {
  writeCookie(name, "", 0);
};

const formatValue = (value: unknown) => {
  if (value === undefined || value === null || value === "") {
    return "N/A";
  }
  if (Array.isArray(value)) {
    return value.length ? value.join(", ") : "N/A";
  }
  return String(value);
};

export const countMainlandBrowserSignals = (
  signals: BrowserSignal[],
): number => signals.filter(signal => signal.result === true).length;

export const readIpSignal = (data: IpApiResponse | null): IpSignal => {
  if (!data?.ip && !data?.geo && !data?.network) {
    return {
      result: null,
      value: "N/A",
      detail: "We cannot detect your IP information.",
      data,
    };
  }

  const country = data.geo?.countryCode?.toUpperCase();
  const location = [data.geo?.city, data.geo?.region?.name, country]
    .filter(Boolean)
    .join(", ");
  const forwardedIp = data.headers?.values?.["x-real-ip"];
  const ipAddress
    = data.ip?.address || (forwardedIp ? String(forwardedIp) : undefined);
  const asn = data.network?.asn
    ? `AS${String(data.network.asn).replace(/^AS/i, "")}`
    : "";

  return {
    result: country ? country === "CN" : null,
    value: location || country || "N/A",
    detail:
      ipAddress && asn && country
        ? `You are visiting our site from ${ipAddress} with ${asn}, located in ${country}.`
        : "We cannot detect your IP information.",
    ipAddress,
    asn,
    country,
    data,
  };
};

export const fetchIpSignal = async (): Promise<IpSignal> => {
  const response = await fetch(IP_API_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data = (await response.json()) as IpApiResponse;
  return readIpSignal(data);
};

export type InternalRuleBypassQueryAction = "true" | "false";

export const parseInternalRuleBypassQueryAction = (
  value: string | null,
): InternalRuleBypassQueryAction | null => {
  if (!value) {
    return null;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === "true") {
    return "true";
  }
  if (normalized === "false") {
    return "false";
  }

  return null;
};

export const applyAndPersistInternalRuleBypassPreference = (
  action: InternalRuleBypassQueryAction,
) => {
  writeCookie(
    INTERNAL_RULE_BYPASS_COOKIE,
    action,
    INTERNAL_RULE_BYPASS_MAX_AGE_SECONDS,
  );
  deleteCookie(LEGACY_INTERNAL_RULE_BYPASS_COOKIE);
};

export const initializeInternalRuleBypassPreference = () => {
  const preference
    = parseInternalRuleBypassQueryAction(
      readCookie(INTERNAL_RULE_BYPASS_COOKIE)
      ?? readCookie(LEGACY_INTERNAL_RULE_BYPASS_COOKIE),
    ) ?? "false";

  applyAndPersistInternalRuleBypassPreference(preference);
};

const syncInternalRuleBypassPreferenceFromUrl = () => {
  if (!isBrowser()) {
    return;
  }

  const action = parseInternalRuleBypassQueryAction(
    new URL(window.location.href).searchParams.get("bypass"),
  );

  if (action) {
    applyAndPersistInternalRuleBypassPreference(action);
  }
};

const isInternalRuleBypassed = (): boolean =>
  readCookie(INTERNAL_RULE_BYPASS_COOKIE) === "true";

export const detectInternalMainlandRule
  = async (): Promise<InternalMainlandRuleSignal> => {
    if (!isBrowser()) {
      return {
        id: "internal-rule-check-result",
        result: null,
        bypassed: false,
        detail: "Browser networking is unavailable.",
      };
    }

    syncInternalRuleBypassPreferenceFromUrl();

    if (isInternalRuleBypassed()) {
      return {
        id: "internal-rule-check-result",
        result: false,
        bypassed: true,
        detail: "Internal connectivity rule is bypassed by cookie.",
      };
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);

    try {
      await fetch(INTERNAL_CONNECTIVITY_CHECK_URL, {
        cache: "no-store",
        mode: "no-cors",
        signal: controller.signal,
      });

      return {
        id: "internal-rule-check-result",
        result: false,
        bypassed: false,
        detail: "Internal connectivity target is reachable.",
      };
    }
    catch {
      return {
        id: "internal-rule-check-result",
        result: true,
        bypassed: false,
        detail: "Internal connectivity target is unreachable.",
      };
    }
    finally {
      window.clearTimeout(timeout);
    }
  };

const detectLanguage = (): BrowserSignal => {
  if (typeof navigator === "undefined") {
    return {
      id: "language",
      label: "Browser Language",
      result: null,
      value: "N/A",
      detail: "navigator is unavailable.",
    };
  }

  const primary = navigator.language || "en";
  const languages = navigator.languages?.length
    ? navigator.languages
    : [primary];
  const matched = languages.some(lang => mainlandLanguagePattern.test(lang));

  return {
    id: "language",
    label: "Browser Language",
    result: matched,
    value: formatValue(languages),
    detail: "Matches any ISO language code for mainland China.",
  };
};

const detectTimeZone = (): BrowserSignal => {
  const timeZone
    = typeof Intl === "object" && typeof Intl.DateTimeFormat === "function"
      ? new Intl.DateTimeFormat().resolvedOptions().timeZone
      : "";

  if (timeZone) {
    return {
      id: "timezone",
      label: "Time Zone",
      result: mainlandTimeZones.has(timeZone),
      value: timeZone,
      detail: "Uses known mainland China tzdata names and legacy aliases.",
    };
  }

  const offset = new Date().getTimezoneOffset();

  return {
    id: "timezone",
    label: "Time Zone",
    result: offset === -480,
    value: `UTC${offset <= 0 ? "+" : "-"}${Math.abs(offset / 60)}`,
    detail: "Intl time zone unavailable; fell back to UTC offset.",
  };
};

const getCharRenderStats = (char: string) => {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const fontSize = 100;

  if (!context) {
    throw new Error("Canvas context not supported");
  }

  canvas.width = fontSize;
  canvas.height = fontSize;
  context.font = `${fontSize}px sans-serif`;
  context.fillStyle = "black";
  context.textBaseline = "top";
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillText(char, 0, 0);

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  let isMono = true;
  let opaquePixelCount = 0;

  for (let index = 0; index < imageData.data.length; index += 4) {
    const red = imageData.data[index];
    const green = imageData.data[index + 1];
    const blue = imageData.data[index + 2];
    const alpha = imageData.data[index + 3];

    if (alpha > 0) {
      opaquePixelCount += 1;
      if (isMono && !(red === green && green === blue)) {
        isMono = false;
      }
    }
  }

  canvas.remove();
  return { isMono, opaquePixelCount };
};

const isWindows = (): boolean => {
  if (typeof navigator === "undefined") {
    return false;
  }
  if (navigator.platform?.startsWith("Win")) {
    return true;
  }
  return /Windows/i.test(navigator.userAgent ?? "");
};

const detectEmoji = (): BrowserSignal => {
  if (!isBrowser()) {
    return {
      id: "emoji",
      label: "Emoji Rendering",
      result: null,
      value: "N/A",
      detail: "DOM canvas is unavailable.",
    };
  }

  if (isWindows()) {
    return {
      id: "emoji",
      label: "Emoji Rendering",
      result: null,
      value: "Windows",
      detail: "Windows does not provide a reliable flag emoji signal.",
    };
  }

  try {
    const controlEmoji = String.fromCodePoint(0x1F600);
    const taiwanFlag = String.fromCodePoint(0x1F1F9, 0x1F1FC);
    const control = getCharRenderStats(controlEmoji);

    if (control.opaquePixelCount === 0 || control.isMono) {
      return {
        id: "emoji",
        label: "Emoji Rendering",
        result: null,
        value: "Unsupported",
        detail: "Color emoji rendering is unavailable or protected.",
      };
    }

    const flag = getCharRenderStats(taiwanFlag);
    const matched = flag.opaquePixelCount === 0 || flag.isMono;

    return {
      id: "emoji",
      label: "Emoji Rendering",
      result: matched,
      value: matched ? "Flag fallback detected" : "Color flag rendered",
      detail: "Checks whether the Taiwan flag emoji falls back after color emoji support is confirmed.",
    };
  }
  catch (error) {
    return {
      id: "emoji",
      label: "Emoji Rendering",
      result: null,
      value: "N/A",
      detail: error instanceof Error ? error.message : "Canvas test failed.",
    };
  }
};

const isFontAvailable = (
  context: CanvasRenderingContext2D,
  font: string,
): boolean => {
  const baseFonts = ["monospace", "sans-serif", "serif"];
  const sample = "mmmmmmmmmmlli中文测试";

  return baseFonts.some((baseFont) => {
    context.font = `72px ${baseFont}`;
    const baseWidth = context.measureText(sample).width;
    context.font = `72px "${font}", ${baseFont}`;
    const fontWidth = context.measureText(sample).width;
    return fontWidth !== baseWidth;
  });
};

const formatPlural = (count: number, singular: string, plural = `${singular}s`) =>
  count === 1 ? singular : plural;

const detectFont = (): BrowserSignal => {
  if (!isBrowser()) {
    return {
      id: "font",
      label: "Chinese Fonts",
      result: null,
      value: "N/A",
      detail: "DOM canvas is unavailable.",
    };
  }

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    return {
      id: "font",
      label: "Chinese Fonts",
      result: null,
      value: "N/A",
      detail: "Canvas context not supported.",
    };
  }

  const matchedFonts = chineseFonts.filter(font =>
    isFontAvailable(context, font),
  );
  canvas.remove();
  const matchedCount = matchedFonts.length;

  return {
    id: "font",
    label: `Chinese Fonts`,
    result: matchedCount > 0,
    value: `${matchedCount} ${formatPlural(matchedCount, "font")} found`,
    detail: "Detects the availability of selected Chinese fonts.",
    matches: matchedFonts,
  };
};

export const detectBrowserSignals = (): BrowserSignal[] => [
  detectLanguage(),
  detectTimeZone(),
  detectEmoji(),
  detectFont(),
];

export const isBrowserMainlandLike = (signals: BrowserSignal[]): boolean =>
  countMainlandBrowserSignals(signals) === signals.length && signals.length > 0;

export const shouldTreatAsMainlandUser = (
  ipSignal: IpSignal | null,
  browserSignals: BrowserSignal[],
  internalRuleSignal: InternalMainlandRuleSignal | null = null,
): boolean =>
  internalRuleSignal?.result === true
  || ipSignal?.result === true || isBrowserMainlandLike(browserSignals);

export const resolveMainlandVerdict = (
  ipSignal: IpSignal | null,
  browserSignals: BrowserSignal[],
  internalRuleSignal: InternalMainlandRuleSignal | null = null,
): MainlandVerdict => {
  const ipResult = ipSignal?.result ?? null;
  const mainlandBrowserSignalCount = countMainlandBrowserSignals(browserSignals);
  const totalBrowserSignals = browserSignals.length || 4;

  if (internalRuleSignal?.result === true) {
    return {
      kind: "mainland",
      title: "Mainland China User",
      summary: `You are flagged as a mainland China user.\nYou may need a proxy to use some regional-restricted services, but your account is very likely to be suspended.`,
    };
  }

  if (ipResult === true) {
    return {
      kind: "mainland",
      title: "Mainland China User",
      summary: `You are flagged as a mainland China user.\nYou may need a proxy to use some regional-restricted services, but your account is very likely to be suspended.`,
    };
  }

  if (mainlandBrowserSignalCount === totalBrowserSignals) {
    return {
      kind: "mainland",
      title: "Mainland China User",
      summary: `You are flagged as a mainland China user.\nYou may need a proxy to use some regional-restricted services, but your account is very likely to be suspended.`,
    };
  }

  if (ipResult === null || mainlandBrowserSignalCount >= 2) {
    return {
      kind: "suspected-mainland",
      title: "Suspected Mainland China User",
      summary: `You are flagged as a suspected mainland China user.\nUsing some regional-restricted services may still carry risk.`,
    };
  }

  return {
    kind: "non-mainland",
    title: "Non-mainland China User",
    summary: `You are flagged as a non-mainland China user.\nFollow each service's rules when using regional-restricted services.`,
  };
};
