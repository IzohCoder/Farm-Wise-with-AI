// server.js — Express entry point for the USSD Farmer Registration System
require('dotenv').config();

const express = require('express');
const bodyParser = require('body-parser');
const { handleUSSD } = require('./ussdHandler');
const { getAllFarmers } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Parse URL-encoded bodies (Africa's Talking sends form-encoded POST requests)
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// ── USSD Callback Endpoint ─────────────────────────────────────────────────
// Africa's Talking sends POST requests with:
//   sessionId   — unique session identifier
//   serviceCode — the USSD shortcode dialled
//   phoneNumber — caller's phone number
//   text        — all user inputs concatenated with '*'
app.post('/ussd', async (req, res) => {
  const { sessionId, serviceCode, phoneNumber, text } = req.body;

  console.log(`[USSD] sessionId=${sessionId} | phone=${phoneNumber} | text="${text}"`);

  try {
    const response = await handleUSSD({ sessionId, phoneNumber, text });
    // Africa's Talking requires a plain text response (no JSON)
    res.set('Content-Type', 'text/plain');
    res.send(response);
  } catch (err) {
    console.error('[USSD] Unhandled error:', err.message);
    res.set('Content-Type', 'text/plain');
    res.send('END An error occurred. Please try again later.');
  }
});

// ── Admin: View Registered Farmers ────────────────────────────────────────
// A simple JSON endpoint to inspect registered farmers (for development/testing)
app.get('/farmers', (req, res) => {
  try {
    const farmers = getAllFarmers();
    res.json({ count: farmers.length, farmers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Health Check ──────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Farm Wise — USSD Farmer Registration',
    endpoints: {
      ussd: 'POST /ussd',
      farmers: 'GET /farmers',
    },
  });
});

// ── Start Server ──────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🌱  Farm Wise USSD Server running on http://localhost:${PORT}`);
  console.log(`   USSD callback → POST http://localhost:${PORT}/ussd`);
  console.log(`   View farmers  → GET  http://localhost:${PORT}/farmers\n`);
});
