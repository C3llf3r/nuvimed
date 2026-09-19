import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import translationEN from './locales/en/translation.json';
import translationES from './locales/es/translation.json';

const resources = {
  en: {
    translation: translationEN,
  },
  es: {
    translation: translationES,
  },
};

i18n
  .use(LanguageDetector) // Detecta el idioma del navegador automáticamente
  .use(initReactI18next) // Conecta i18n con React
  .init({
    resources,
    fallbackLng: 'es', // Idioma por defecto si no detecta inglés
    interpolation: {
      escapeValue: false, // React ya se encarga de proteger contra XSS
    },
  });

export default i18n;
