// Complete bilingual copy dictionary (zh / en) for the BUAA HEP public website.
// Composed from publicHomeI18n (homepage/chrome) + publicSubpageI18n (subpages)
// so homepage visitors never download subpage-only copy while subpages and tests
// keep 100% synchronous key-tree parity.

import {
  SUPPORTED_LOCALES,
  publicHomeI18n,
} from './publicHomeI18n.js'
import {
  directionTranslationsEn,
  publicationCategoryLabelsEn,
  resourceCategoryLabelsEn,
  resourceDescriptionsEn,
  peopleTranslationsEn,
} from './publicHomeEnContent.js'
import { publicSubpageI18n } from './publicSubpageI18n.js'

export {
  SUPPORTED_LOCALES,
  directionTranslationsEn,
  publicationCategoryLabelsEn,
  resourceCategoryLabelsEn,
  resourceDescriptionsEn,
  peopleTranslationsEn,
}

export const publicI18n = {
  zh: {
    ...publicHomeI18n.zh,
    ...publicSubpageI18n.zh,
  },
  en: {
    ...publicHomeI18n.en,
    ...publicSubpageI18n.en,
  },
}
