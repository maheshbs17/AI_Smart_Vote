import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./en/translation.json";
import kn from "./kn/translation.json";
import hi from "./hi/translation.json";

const STORAGE_KEY = "ai_smart_vote_lang";

function getInitialLanguage(): string {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "en" || saved === "kn" || saved === "hi") {
      return saved;
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return "en";
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    kn: { translation: kn },
    hi: { translation: hi },
  },
  lng: getInitialLanguage(),
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
});

i18n.on("languageChanged", (lng) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, lng);
  } catch {
    // Ignore storage errors
  }
  if (typeof document !== "undefined") {
    document.documentElement.lang = lng;
  }
});

export default i18n;
