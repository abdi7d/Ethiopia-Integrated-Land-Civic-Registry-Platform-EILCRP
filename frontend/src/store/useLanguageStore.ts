import { create } from "zustand";
import { persist } from "zustand/middleware";

export type LanguageMode = "en_am" | "en_om" | "en" | "am" | "om";

interface LanguageState {
  mode: LanguageMode;
  setMode: (mode: LanguageMode) => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      mode: "en_am", // Default: English (Amharic)
      setMode: (mode) => set({ mode }),
    }),
    {
      name: "gelan_language_mode",
    }
  )
);

/**
 * Format label according to the active language mode:
 * - "en_am" => "English (Amharic)"
 * - "en_om" => "English (Afaan Oromoo)"
 * - "en"    => "English"
 * - "am"    => "Amharic"
 * - "om"    => "Afaan Oromoo"
 */
export function formatTrilingualLabel(
  mode: LanguageMode,
  en: string,
  am?: string,
  om?: string
): string {
  switch (mode) {
    case "en_am":
      return am ? `${en} (${am})` : en;
    case "en_om":
      return om ? `${en} (${om})` : en;
    case "am":
      return am || en;
    case "om":
      return om || en;
    case "en":
    default:
      return en;
  }
}

/**
 * React hook to get the trilingual formatter
 */
export function useTrilingual() {
  const { mode, setMode } = useLanguageStore();
  const t = (en: string, am?: string, om?: string) => formatTrilingualLabel(mode, en, am, om);
  return { mode, setMode, t };
}
