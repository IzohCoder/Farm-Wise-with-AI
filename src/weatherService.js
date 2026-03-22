// weatherService.js — Open-Meteo free weather forecast (no API key required)
// Geocoding: https://geocoding-api.open-meteo.com
// Forecast:  https://api.open-meteo.com
// Free tier supports up to 16-day daily forecasts.

const https = require('https');

/**
 * Make a simple HTTPS GET request and return the parsed JSON body.
 * @param {string} url
 * @returns {Promise<object>}
 */
function httpsGet(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(new Error('Invalid JSON from weather API'));
          }
        });
      })
      .on('error', reject);
  });
}

/**
 * Geocode a plain-text location to lat/lon using Open-Meteo Geocoding API.
 * @param {string} locationText  - e.g. "Nakuru", "Mombasa County"
 * @returns {Promise<{lat: number, lon: number, name: string}>}
 * @throws Error if the location is not found
 */
async function geocodeLocation(locationText) {
  const encoded = encodeURIComponent(locationText.trim());
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encoded}&count=1&language=en&format=json`;

  console.log(`[Weather] Geocoding: "${locationText}"`);
  const json = await httpsGet(url);

  if (!json.results || json.results.length === 0) {
    throw new Error(`Location not found: ${locationText}`);
  }

  const { latitude, longitude, name, admin1, country } = json.results[0];
  const displayName = [name, admin1, country].filter(Boolean).join(', ');
  console.log(`[Weather] Geocoded to: ${displayName} (${latitude}, ${longitude})`);

  return { lat: latitude, lon: longitude, name: displayName };
}

// WMO weather interpretation codes → short human-readable label
// https://open-meteo.com/en/docs#weathervariables
const WMO_CODES = {
  0: 'Sunny',
  1: 'Mainly Clear', 2: 'Partly Cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Fog',
  51: 'Light Drizzle', 53: 'Drizzle', 55: 'Heavy Drizzle',
  61: 'Light Rain', 63: 'Rain', 65: 'Heavy Rain',
  71: 'Light Snow', 73: 'Snow', 75: 'Heavy Snow',
  80: 'Showers', 81: 'Showers', 82: 'Heavy Showers',
  95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm',
};

function describeCode(code) {
  return WMO_CODES[code] ?? 'Mixed';
}

/**
 * Fetch 16-day daily forecast from Open-Meteo.
 * @param {number} lat
 * @param {number} lon
 * @returns {Promise<{dates: string[], maxTemps: number[], minTemps: number[], precip: number[], codes: number[]}>}
 */
async function fetchForecast(lat, lon) {
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat}&longitude=${lon}` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode` +
    `&forecast_days=16` +
    `&timezone=Africa%2FNairobi`;

  console.log(`[Weather] Fetching forecast for (${lat}, ${lon})`);
  const json = await httpsGet(url);

  if (!json.daily) {
    throw new Error('No daily data in Open-Meteo response');
  }

  return {
    dates: json.daily.time,
    maxTemps: json.daily.temperature_2m_max,
    minTemps: json.daily.temperature_2m_min,
    precip: json.daily.precipitation_sum,
    codes: json.daily.weathercode,
  };
}

/**
 * Format the raw forecast data into a compact SMS-friendly string.
 * @param {string} locationName
 * @param {{dates, maxTemps, minTemps, precip, codes}} data
 * @param {'en'|'sw'} lang
 * @returns {string}
 */
function formatForecastSMS(locationName, data, lang) {
  const header =
    lang === 'sw'
      ? `Farm Wise | Utabiri wa Hewa - ${locationName} (siku 16):\n`
      : `Farm Wise | 16-Day Forecast - ${locationName}:\n`;

  const lines = data.dates.map((dateStr, i) => {
    // dateStr is "YYYY-MM-DD" — shorten to "MMM DD"
    const d = new Date(dateStr + 'T00:00:00');
    const label = d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
    const max = Math.round(data.maxTemps[i]);
    const min = Math.round(data.minTemps[i]);
    const rain = data.precip[i] != null ? data.precip[i].toFixed(1) : '0.0';
    const desc = describeCode(data.codes[i]);
    return `${label}: ${max}/${min}°C ${rain}mm ${desc}`;
  });

  return header + lines.join('\n');
}

/**
 * Full pipeline: geocode location → fetch forecast → format SMS text.
 * @param {string} locationText
 * @param {'en'|'sw'} lang
 * @returns {Promise<{smsText: string, locationName: string}>}
 * @throws Error if location not found or API fails
 */
async function getWeatherSMSText(locationText, lang) {
  const { lat, lon, name } = await geocodeLocation(locationText);
  const data = await fetchForecast(lat, lon);
  const smsText = formatForecastSMS(name, data, lang);
  console.log(`[Weather] SMS text ready (${smsText.length} chars)`);
  return { smsText, locationName: name };
}

module.exports = { getWeatherSMSText, geocodeLocation };
