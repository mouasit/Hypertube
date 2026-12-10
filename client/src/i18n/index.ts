import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import { LanguageCodeSchema } from '../../../common/schema/Languages.schema';
import enJson from './locales/en/translation.json';
import esJson from './locales/es/translation.json';
import frJson from './locales/fr/translation.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: {
        translation: enJson,
      },
      fr: {
        translation: frJson,
      },
      es: {
        translation: esJson,
      },
    },

    supportedLngs: LanguageCodeSchema.options,
    fallbackLng: 'en',

    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;
