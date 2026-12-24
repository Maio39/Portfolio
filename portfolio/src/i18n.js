import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import it from './locales/it/translation.json';
import en from './locales/en/translation.json';

const showLanguage = (lng) => { document.documentElement.lang = lng; };
i18n.on('languageChanged', showLanguage);

i18n.use(LanguageDetector).use(initReactI18next).init({
  resources: { it: { translation: it }, en: { translation: en } },
  supportedLngs: ['it', 'en'],
  fallbackLng: 'en',
  load: 'languageOnly',
  detection: { order: ['localStorage', 'navigator'], caches: ['localStorage'] },
  interpolation: { escapeValue: false },
});

export default i18n;
