// Homepage & shared public-chrome bilingual dictionary (zh / en).
// Subpage-only copy lives in publicSubpageI18n.js so the initial / bundle stays lean.
import { publicHomeI18nZh } from './publicHomeI18nZh.js'
import { publicHomeI18nEn } from './publicHomeI18nEn.js'

export const SUPPORTED_LOCALES = Object.freeze(['zh', 'en'])

export const publicHomeI18n = {
  zh: publicHomeI18nZh,
  en: publicHomeI18nEn,
}
