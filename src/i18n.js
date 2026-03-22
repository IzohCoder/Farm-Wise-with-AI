// i18n.js — Translation strings for English (en) and Kiswahili (sw)
// Usage: t('en', 'welcome') or t('sw', 'welcome')

const STRINGS = {
  // ── Language selection (Step 0) ───────────────────────────────────────────
  langSelect: {
    en: 'CON Welcome to Farm Wise!\nSelect Language:\n1. English\n2. Kiswahili',
    sw: 'CON Karibu Farm Wise!\nChagua Lugha:\n1. Kiingereza\n2. Kiswahili',
  },
  invalidLang: {
    en: 'CON Invalid choice.\nSelect Language:\n1. English\n2. Kiswahili',
    sw: 'CON Chaguo si sahihi.\nChagua Lugha:\n1. Kiingereza\n2. Kiswahili',
  },

  // ── Main menu (Step 1) ────────────────────────────────────────────────────
  mainMenu: {
    en:
      'CON Farm Wise — Main Menu\n' +
      '1. Register as a farmer\n' +
      '2. Ask a farming question\n' +
      '3. Get weather forecast',
    sw:
      'CON Farm Wise — Menyu Kuu\n' +
      '1. Jisajili kama mkulima\n' +
      '2. Uliza swali la kilimo\n' +
      '3. Pata utabiri wa hali ya hewa',
  },
  invalidMenu: {
    en: 'CON Invalid choice. Please select 1, 2, or 3.',
    sw: 'CON Chaguo si sahihi. Tafadhali chagua 1, 2, au 3.',
  },

  // ── Registration sub-flow ─────────────────────────────────────────────────
  askName: {
    en: 'CON Farmer Registration\n────────────────────\nAndika jina lako kamili:', // user approved this string
    sw: 'CON Usajili wa Mkulima\n────────────────────\nAndika jina lako kamili:',
  },
  nameEmpty: {
    en: 'CON Name cannot be empty.\nAndika jina lako kamili:',
    sw: 'CON Jina haliwezi kuachwa tupu.\nAndika jina lako kamili:',
  },
  askLocation: {
    en: 'CON Taja eneo lako (mfano: Kaunti):', // user approved this for both lang
    sw: 'CON Taja eneo lako (mfano: Kaunti):',
  },
  locationEmpty: {
    en: 'CON Location cannot be empty.\nTaja eneo lako (mfano: Kaunti):',
    sw: 'CON Eneo haliwezi kuachwa tupu.\nTaja eneo lako (mfano: Kaunti):',
  },
  askProduce: {
    en: 'CON What do you intend to produce?\n(e.g. Maize, Milk, Beef, Eggs):',
    sw: 'CON Unakusudia kuzalisha nini?\n(mfano: Mahindi, Maziwa, Nyama, Mayai):',
  },
  produceEmpty: {
    en: 'CON Product cannot be empty.\nWhat do you intend to produce?\n(e.g. Maize, Milk, Beef, Eggs):',
    sw: 'CON Bidhaa haiwezi kuachwa tupu.\nUnakusudia kuzalisha nini?\n(mfano: Mahindi, Maziwa, Nyama, Mayai):',
  },
  regSuccess: {
    en: (name, location, produce, firstName) =>
      `END Registration Successful!\n────────────────────\nName: ${name}\nLocation: ${location}\nProduct: ${produce}\n\nWelcome, ${firstName}! A confirmation SMS has been sent.`,
    sw: (name, location, produce, firstName) =>
      `END Usajili Umefanikiwa!\n────────────────────\nJina: ${name}\nEneo: ${location}\nBidhaa: ${produce}\n\nKaribu, ${firstName}! SMS ya uthibitisho imetumwa.`,
  },

  // ── AI Q&A sub-flow ───────────────────────────────────────────────────────
  askQuestion: {
    en: 'CON Ask a Farming Question\nAndika swali lako la kilimo:',
    sw: 'CON Uliza Swali la Kilimo\nAndika swali lako la kilimo:',
  },
  questionEmpty: {
    en: 'CON Question cannot be empty.\nAndika swali lako la kilimo:',
    sw: 'CON Swali haliwezi kuachwa tupu.\nAndika swali lako la kilimo:',
  },
  questionEnd: {
    en: 'END Your question has been received.\nJibu limetumwa kwa SMS.',
    sw: 'END Swali lako limepokelewa.\nJibu limetumwa kwa SMS.',
  },

  // ── Weather sub-flow ──────────────────────────────────────────────────────
  askWeatherLocation: {
    en: 'CON Weather Forecast\nTaja eneo lako kwa ajili ya utabiri:',
    sw: 'CON Utabiri wa Hali ya Hewa\nTaja eneo lako kwa ajili ya utabiri:',
  },
  weatherLocationEmpty: {
    en: 'CON Location cannot be empty.\nTaja eneo lako kwa ajili ya utabiri:',
    sw: 'CON Eneo haliwezi kuachwa tupu.\nTaja eneo lako kwa ajili ya utabiri:',
  },
  weatherEnd: {
    en: 'END Weather forecast is being prepared.\nUtabiri wa hali ya hewa umetumwa kwa SMS.',
    sw: 'END Utabiri unatengenezwa.\nUtabiri wa hali ya hewa umetumwa kwa SMS.',
  },
  weatherNotFound: {
    en: 'END Location not found. Please try again with a known county or city name.',
    sw: 'END Eneo halipatikani. Jaribu tena kwa jina lingine la kaunti au mji.',
  },

  // ── Generic errors ────────────────────────────────────────────────────────
  generalError: {
    en: 'END An error occurred. Please dial again.',
    sw: 'END Hitilafu imetokea. Tafadhali piga tena.',
  },
};

/**
 * Get a translated string.
 * @param {'en'|'sw'} lang - Language code
 * @param {string} key     - Key from STRINGS
 * @returns {string}
 */
function t(lang, key) {
  const entry = STRINGS[key];
  if (!entry) return `[missing: ${key}]`;
  return entry[lang] ?? entry.en;
}

module.exports = { t, STRINGS };
