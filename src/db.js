// db.js — JSON file-based storage for farmer registrations
// Uses only Node.js built-in modules (no native compilation needed)
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'farmers.json');

/**
 * Read all records from the JSON store.
 * @returns {Array}
 */
function readAll() {
  if (!fs.existsSync(DB_PATH)) {
    return [];
  }
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    return [];
  }
}

/**
 * Save a farmer record to the JSON store.
 * @param {{ name: string, phone: string, location: string, produce: string }} data
 */
function saveFarmer(data) {
  const farmers = readAll();
  const record = {
    id: farmers.length + 1,
    ...data,
    registered_at: new Date().toISOString(),
  };
  farmers.push(record);
  fs.writeFileSync(DB_PATH, JSON.stringify(farmers, null, 2), 'utf8');
  return record;
}

/**
 * Get all registered farmers (for debugging/admin).
 * @returns {Array}
 */
function getAllFarmers() {
  return readAll().reverse(); // newest first
}

module.exports = { saveFarmer, getAllFarmers };
