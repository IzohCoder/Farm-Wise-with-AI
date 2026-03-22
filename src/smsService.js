// smsService.js — Africa's Talking SMS sender
require('dotenv').config();

// Node.js v24 uses OpenSSL 3 which is stricter — the AT SDK needs legacy provider
// This sets the option programmatically without changing global Node flags
const tls = require('tls');
const origCreate = tls.createSecureContext;
tls.createSecureContext = (opts = {}) =>
  origCreate({ ...opts, secureOptions: require('crypto').constants.SSL_OP_LEGACY_SERVER_CONNECT });

const AfricasTalking = require('africastalking');

const credentials = {
  apiKey: process.env.AT_API_KEY,
  username: process.env.AT_USERNAME,
};

const AT = AfricasTalking(credentials);
const sms = AT.SMS;

/**
 * Send a welcome SMS to a newly registered farmer.
 * @param {string} phone     - Farmer's phone number (e.g. +254712345678)
 * @param {string} name      - Farmer's full name
 * @param {string} produce   - What the farmer intends to produce
 * @param {string} location  - Farmer's location
 * @param {'en'|'sw'} lang   - Language used in this session
 * @returns {Promise}
 */
async function sendWelcomeSMS(phone, name, produce, location, lang = 'en') {
  const message =
    lang === 'sw'
      ? `Habari ${name}! Karibu Farm Wise. Usajili wako umefanikiwa. Tutakutumia vidokezo vya uzalishaji wa ${produce} katika ${location}. Kilimo bora!`
      : `Hello ${name}! Welcome to Farm Wise. Your registration is successful. We will send you agricultural tips for producing ${produce} in ${location}. Happy farming!`;

  try {
    const result = await sms.send({
      to: [phone],
      message,
      from: process.env.AT_SENDER_ID || undefined,
    });
    console.log('[SMS] Welcome message sent:', JSON.stringify(result));
    return result;
  } catch (error) {
    console.error('[SMS] Failed to send welcome message:', error.message);
  }
}

/**
 * Send the AI-generated production guide to the farmer via SMS.
 * Africa's Talking automatically splits long messages into segments.
 * @param {string} phone      - Farmer's phone number
 * @param {string} firstName  - Farmer's first name
 * @param {string} produce    - The product the guide is about
 * @param {string} guideText  - The full AI-generated guide text
 * @param {'en'|'sw'} lang    - Language used in this session
 * @returns {Promise}
 */
async function sendFarmingGuide(phone, firstName, produce, guideText, lang = 'en') {
  const header =
    lang === 'sw'
      ? `Farm Wise | MWONGOZO WA ${produce.toUpperCase()} kwa ${firstName}:\n\n`
      : `Farm Wise | ${produce.toUpperCase()} GUIDE for ${firstName}:\n\n`;

  const message = header + guideText;

  try {
    const result = await sms.send({
      to: [phone],
      message,
      from: process.env.AT_SENDER_ID || undefined,
    });
    console.log('[SMS] Farming guide sent:', JSON.stringify(result));
    return result;
  } catch (error) {
    console.error('[SMS] Failed to send farming guide:', error.message);
  }
}

/**
 * Send an AI-generated answer to a farmer's question via SMS.
 * @param {string} phone       - Farmer's phone number
 * @param {string} question    - The original question (for context in SMS header)
 * @param {string} answerText  - The AI-generated answer
 * @param {'en'|'sw'} lang     - Language used in this session
 * @returns {Promise}
 */
async function sendAIAnswerSMS(phone, question, answerText, lang = 'en') {
  const header =
    lang === 'sw'
      ? `Farm Wise | Swali lako:\n"${question.slice(0, 80)}"\n\nJibu:\n`
      : `Farm Wise | Your Question:\n"${question.slice(0, 80)}"\n\nAnswer:\n`;

  const message = header + answerText;

  try {
    const result = await sms.send({
      to: [phone],
      message,
      from: process.env.AT_SENDER_ID || undefined,
    });
    console.log('[SMS] AI answer sent:', JSON.stringify(result));
    return result;
  } catch (error) {
    console.error('[SMS] Failed to send AI answer:', error.message);
  }
}

/**
 * Send a weather forecast to a farmer via SMS.
 * @param {string} phone         - Farmer's phone number
 * @param {string} forecastText  - The formatted forecast text from weatherService
 * @returns {Promise}
 */
async function sendWeatherForecastSMS(phone, forecastText) {
  try {
    const result = await sms.send({
      to: [phone],
      message: forecastText,
      from: process.env.AT_SENDER_ID || undefined,
    });
    console.log('[SMS] Weather forecast sent:', JSON.stringify(result));
    return result;
  } catch (error) {
    console.error('[SMS] Failed to send weather forecast:', error.message);
  }
}

module.exports = { sendWelcomeSMS, sendFarmingGuide, sendAIAnswerSMS, sendWeatherForecastSMS };
