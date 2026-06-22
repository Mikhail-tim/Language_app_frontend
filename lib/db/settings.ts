const KEY_DAILY_NEW_CAP = "language_app_daily_new_cap";
const KEY_DISPLAY_NAME = "language_app_display_name";
const DEFAULT_DAILY_CAP = 10;

export function getDailyNewWordsCap(): number {
  if (typeof window === "undefined") return DEFAULT_DAILY_CAP;
  const v = localStorage.getItem(KEY_DAILY_NEW_CAP);
  if (v === null) return DEFAULT_DAILY_CAP;
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n >= 1 && n <= 50 ? n : DEFAULT_DAILY_CAP;
}

export function setDailyNewWordsCap(cap: number): void {
  localStorage.setItem(KEY_DAILY_NEW_CAP, String(Math.max(1, Math.min(50, cap))));
}

export function getDisplayName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(KEY_DISPLAY_NAME) ?? "";
}

export function setDisplayName(name: string): void {
  localStorage.setItem(KEY_DISPLAY_NAME, name);
}
