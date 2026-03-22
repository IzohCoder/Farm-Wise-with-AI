// ussdHandler.js — USSD session state machine (v2)
//
// Two-level state machine:
//   Level 1 — Language gate  (parts[0] = '1' English | '2' Kiswahili)
//   Level 2 — Main menu      (parts[1] = '1' Register | '2' Ask | '3' Weather)
//   Level 3 — Sub-flow       (parts[2..N] vary per menu branch)
//
// Session state (language) is stored in-memory in sessionMap and is cleared
// whenever the session ends via an 'END' response.

const { saveFarmer } = require('./db');
const { sendWelcomeSMS, sendFarmingGuide, sendAIAnswerSMS, sendWeatherForecastSMS } = require('./smsService');
const { generateFarmingGuide, answerFarmingQuestion } = require('./aiService');
const { getWeatherSMSText } = require('./weatherService');
const { t } = require('./i18n');

// In-memory store: sessionId → { lang: 'en'|'sw' }
const sessionMap = new Map();

/**
 * Derive language from sessionMap (fallback 'en').
 * @param {string} sessionId
 * @returns {'en'|'sw'}
 */
function getLang(sessionId) {
  return sessionMap.get(sessionId)?.lang ?? 'en';
}

/**
 * End a session: remove from map and return an END response.
 * @param {string} sessionId
 * @param {string} message
 * @returns {string}
 */
function endSession(sessionId, message) {
  sessionMap.delete(sessionId);
  return message;
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-flow: REGISTRATION
// parts[2] = name, parts[3] = location, parts[4] = crop
// ─────────────────────────────────────────────────────────────────────────────
function handleRegistration(sessionId, phoneNumber, parts) {
  const lang = getLang(sessionId);

  // Step: ask for name
  if (parts.length === 2) {
    return t(lang, 'askName');
  }

  const name = parts[2].trim();

  // Step: validate name, ask for location
  if (parts.length === 3) {
    if (!name) return t(lang, 'nameEmpty');
    return t(lang, 'askLocation');
  }

  const location = parts[3].trim();

  // Step: validate location, ask for product
  if (parts.length === 4) {
    if (!location) return t(lang, 'locationEmpty');
    return t(lang, 'askProduce');
  }

  const produce = parts[4].trim();

  // Step: validate produce, save, send SMS, end session
  if (parts.length >= 5) {
    if (!produce) return t(lang, 'produceEmpty');

    const firstName = name.split(' ')[0];
    const endMsg = t(lang, 'regSuccess')(name, location, produce, firstName);

    // Save to DB
    try {
      saveFarmer({ name, phone: phoneNumber, location, produce });
      console.log(`[DB] Farmer registered: ${name} | ${phoneNumber} | ${location} | ${produce}`);
    } catch (err) {
      console.error('[DB] Error saving farmer:', err.message);
    }

    // Fire SMS + AI guide asynchronously after USSD response is sent
    setImmediate(async () => {
      await sendWelcomeSMS(phoneNumber, name, produce, location, lang);
      try {
        const guide = await generateFarmingGuide(produce, location, lang);
        await sendFarmingGuide(phoneNumber, firstName, produce, guide, lang);
      } catch (err) {
        console.error('[AI] Failed to generate or send farming guide:', err.message);
      }
    });

    return endSession(sessionId, endMsg);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-flow: AI Q&A
// parts[2] = question text
// ─────────────────────────────────────────────────────────────────────────────
function handleQnA(sessionId, phoneNumber, parts) {
  const lang = getLang(sessionId);

  // Step: ask the question
  if (parts.length === 2) {
    return t(lang, 'askQuestion');
  }

  const question = parts[2].trim();

  // Step: validate question, end session, fire AI answer
  if (parts.length >= 3) {
    if (!question) return t(lang, 'questionEmpty');

    const endMsg = t(lang, 'questionEnd');

    // Fire AI answer asynchronously
    setImmediate(async () => {
      try {
        const answer = await answerFarmingQuestion(question, lang);
        await sendAIAnswerSMS(phoneNumber, question, answer, lang);
      } catch (err) {
        console.error('[AI] Failed to generate or send Q&A answer:', err.message);
      }
    });

    return endSession(sessionId, endMsg);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-flow: WEATHER FORECAST
// parts[2] = location text
// ─────────────────────────────────────────────────────────────────────────────
function handleWeather(sessionId, phoneNumber, parts) {
  const lang = getLang(sessionId);

  // Step: ask for location
  if (parts.length === 2) {
    return t(lang, 'askWeatherLocation');
  }

  const location = parts[2].trim();

  // Step: validate location, end session, fetch & send forecast
  if (parts.length >= 3) {
    if (!location) return t(lang, 'weatherLocationEmpty');

    const endMsg = t(lang, 'weatherEnd');

    // Fire weather fetch + SMS asynchronously
    setImmediate(async () => {
      try {
        const { smsText } = await getWeatherSMSText(location, lang);
        await sendWeatherForecastSMS(phoneNumber, smsText);
      } catch (err) {
        console.error('[Weather] Failed to fetch or send forecast:', err.message);
        // If location geocoding fails we cannot inform the user (session already ended)
        // The END screen already said the forecast would be sent; we just log the failure.
      }
    });

    return endSession(sessionId, endMsg);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Main handler
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Handle a USSD request and return the appropriate response string.
 * @param {string} sessionId
 * @param {string} phoneNumber
 * @param {string} text   - All inputs joined by '*' (empty on first dial)
 * @returns {string}      - Response starting with 'CON' or 'END'
 */
function handleUSSD({ sessionId, phoneNumber, text }) {
  const parts = text ? text.split('*') : [];

  // ── Level 0: Language selection ───────────────────────────────────────────
  if (parts.length === 0) {
    // Clean up any stale session state
    sessionMap.delete(sessionId);
    return t('en', 'langSelect'); // always show in both languages at first
  }

  // ── Resolve language from first input ─────────────────────────────────────
  if (parts.length >= 1 && !sessionMap.has(sessionId)) {
    const langChoice = parts[0].trim();
    if (langChoice === '1') {
      sessionMap.set(sessionId, { lang: 'en' });
    } else if (langChoice === '2') {
      sessionMap.set(sessionId, { lang: 'sw' });
    } else {
      // Invalid language choice — re-show the language screen
      return t('en', 'invalidLang');
    }
  }

  const lang = getLang(sessionId);

  // ── Level 1: Main menu ────────────────────────────────────────────────────
  if (parts.length === 1) {
    return t(lang, 'mainMenu');
  }

  // ── Level 2: Route to sub-flow ────────────────────────────────────────────
  const menuChoice = parts[1].trim();

  if (menuChoice === '1') {
    return handleRegistration(sessionId, phoneNumber, parts);
  }

  if (menuChoice === '2') {
    return handleQnA(sessionId, phoneNumber, parts);
  }

  if (menuChoice === '3') {
    return handleWeather(sessionId, phoneNumber, parts);
  }

  // Invalid main menu choice
  return t(lang, 'invalidMenu');
}

module.exports = { handleUSSD };
