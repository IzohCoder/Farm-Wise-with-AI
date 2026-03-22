// aiService.js — Groq + Llama farming guide generator & Q&A
// Uses Groq's OpenAI-compatible v1 REST API (https://console.groq.com)
// Free tier: 14,400 requests/day, 30 req/min — no billing required.
require('dotenv').config();

const https = require('https');

const GROQ_MODEL = 'llama-3.3-70b-versatile'; // fast, capable, generous free tier
const RETRY_ATTEMPTS = 3;
const RETRY_BASE_DELAY_MS = 2000; // 2s → 4s → 8s

/**
 * Sleep for a given number of milliseconds.
 * @param {number} ms
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * POST a chat completion request to the Groq API.
 * @param {string} prompt
 * @returns {Promise<string>} - The generated text
 */
function callGroq(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: GROQ_MODEL,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1200, // ~4000-5000 chars — plenty of room for a detailed guide
      temperature: 0.7,
    });

    const options = {
      hostname: 'api.groq.com',
      path: '/openai/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Length': Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.error) {
            const err = new Error(json.error.message);
            err.status = res.statusCode;
            return reject(err);
          }
          const text = json.choices?.[0]?.message?.content?.trim();
          if (!text) return reject(new Error('Empty response from Groq'));
          resolve(text);
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

/**
 * Retry wrapper with exponential back-off on rate-limit (429) errors.
 * @param {() => Promise<string>} fn
 * @returns {Promise<string>}
 */
async function withRetry(fn) {
  let lastError;
  for (let attempt = 1; attempt <= RETRY_ATTEMPTS; attempt++) {
    try {
      const text = await fn();
      console.log(`[AI] Response generated (${text.length} chars) on attempt ${attempt}`);
      return text;
    } catch (err) {
      lastError = err;
      const isRateLimit = err.status === 429 || (err.message && err.message.includes('429'));
      if (isRateLimit && attempt < RETRY_ATTEMPTS) {
        const delay = RETRY_BASE_DELAY_MS * Math.pow(2, attempt - 1);
        console.warn(`[AI] Rate limit hit (attempt ${attempt}/${RETRY_ATTEMPTS}). Retrying in ${delay / 1000}s...`);
        await sleep(delay);
      } else {
        break;
      }
    }
  }
  throw lastError;
}

/**
 * Generate a detailed, start-to-finish production guide for a given product and location.
 * Works for both crop farming (maize, wheat) and animal production (milk, beef, eggs, etc.).
 * @param {string} produce   - What the farmer intends to produce (e.g. Maize, Milk, Beef)
 * @param {string} location  - The farmer's location (county/district)
 * @param {'en'|'sw'} lang   - Language for the guide ('en' = English, 'sw' = Kiswahili)
 * @returns {Promise<string>} - The generated farming/production guide text
 */
async function generateFarmingGuide(produce, location, lang = 'en') {
  console.log(`[AI] Generating production guide for ${produce} in ${location} (lang=${lang})...`);

  const langInstruction =
    lang === 'sw'
      ? 'Write your entire response in Kiswahili (Swahili). '
      : 'Write your entire response in English. ';

  const prompt =
    langInstruction +
    `You are an expert agricultural advisor for African farmers. ` +
    `Generate a very detailed, comprehensive guide for producing ${produce} in ${location}. ` +
    `If this is a crop, you MUST explain these phases in deep detail: 1. Land Preparation, 2. Planting (spacing, depth, timing), 3. Watering & Irrigation schedules, 4. Fertilisation (types, ratios, timing), 5. Pest & Disease Control (specific remedies), 6. Harvesting & Storage (moisture levels, preservation methods). ` +
    `If this is an animal product (e.g. milk, beef, eggs, honey), you MUST explain these phases in deep detail: 1. Housing & Setup (space, conditions), 2. Breed Selection, 3. Feeding Timetable & Nutrition, 4. Health & Vaccination Schedules, 5. Daily Management, 6. Harvesting & Marketing. ` +
    `For EACH phase above, you MUST write an in-depth paragraph containing at least 3 descriptive and informative sentences of actionable agricultural data. Do not skip any phase. Use simple, clear language. Do not use markdown formatting.`;

  return withRetry(() => callGroq(prompt));
}

/**
 * Answer a farmer's question concisely in the specified language.
 * The answer is intended to be delivered via SMS so it must be short (≤ 320 chars).
 * @param {string} question  - The farmer's question
 * @param {'en'|'sw'} lang   - Language for the answer
 * @returns {Promise<string>} - The AI answer text
 */
async function answerFarmingQuestion(question, lang = 'en') {
  console.log(`[AI] Answering question (lang=${lang}): "${question.slice(0, 60)}..."`);

  const langInstruction =
    lang === 'sw'
      ? 'Jibu kwa Kiswahili. ' // "Answer in Kiswahili."
      : 'Answer in English. ';

  const prompt =
    langInstruction +
    `You are an expert agricultural advisor for African farmers. ` +
    `Answer the following question concisely and practically. ` +
    `The answer will be sent as an SMS, so keep it under 300 characters. ` +
    `Do not use markdown. Be direct and helpful.\n\nQuestion: ${question}`;

  return withRetry(() => callGroq(prompt));
}

module.exports = { generateFarmingGuide, answerFarmingQuestion };
