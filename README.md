# 🌱 Farm Wise — USSD Farmer Registration System

A USSD-based farmer registration system built with **Node.js**, **Express**, and the **Africa's Talking API**. Farmers dial a USSD shortcode and are guided step-by-step to register their name, location, and intended crop. On completion, a welcome SMS is sent to their phone number.

---

## 📋 USSD Flow

```
Farmer dials *384*12345#
        │
        ▼
  [Step 1] Enter full name
        │
        ▼
  [Step 2] Enter location (county/district)
        │
        ▼
  [Step 3] Enter crop to plant
        │
        ▼
  Registration saved to database
  Welcome SMS sent ✓
  END screen shown ✓
```

---

## 🛠️ Tech Stack

| Layer       | Technology                    |
|-------------|-------------------------------|
| Runtime     | Node.js                       |
| Web Server  | Express.js                    |
| Database    | SQLite (`better-sqlite3`)     |
| USSD & SMS  | Africa's Talking SDK          |
| Tunnel      | ngrok (local development)     |

---

## 🚀 Setup & Running

### 1. Prerequisites

- [Node.js](https://nodejs.org/) v14+
- An [Africa's Talking](https://africastalking.com/) account (Sandbox is free)
- [ngrok](https://ngrok.com/) for exposing localhost to the internet

### 2. Install Dependencies

```bash
cd ussd-farmer-registration
npm install
```

### 3. Configure Environment Variables

```bash
# Copy the example file
copy .env.example .env
```

Then open `.env` and fill in:

```env
PORT=3000
AT_API_KEY=your_sandbox_api_key   # From AT Dashboard → Settings → API Key
AT_USERNAME=sandbox                # Use 'sandbox' for testing
AT_SHORTCODE=*384*12345#           # Your registered shortcode
```

> **Where to find your Sandbox API Key**: Log in to [africastalking.com](https://africastalking.com) → Switch to **Sandbox** → Go to **Settings** → copy your API Key.

### 4. Start the Server

```bash
npm start
# or for auto-reload during development:
npm run dev
```

You should see:
```
🌱  Farm Wise USSD Server running on http://localhost:3000
   USSD callback → POST http://localhost:3000/ussd
   View farmers  → GET  http://localhost:3000/farmers
```

### 5. Expose Localhost with ngrok

In a **new terminal**:
```bash
ngrok http 3000
```

Copy the **Forwarding** URL (e.g. `https://abc123.ngrok.io`).

### 6. Configure Africa's Talking Callback URL

1. Log in to [Africa's Talking](https://africastalking.com) and switch to **Sandbox**.
2. Go to **USSD** in the sandbox dashboard.
3. Create or edit your USSD shortcode and set the **Callback URL** to:
   ```
   https://abc123.ngrok.io/ussd
   ```

### 7. Test with the Sandbox Simulator

1. Go to the [AT Simulator](https://simulator.africastalking.com/).
2. Enter the phone number you want to simulate.
3. Dial your USSD shortcode (e.g. `*384*12345#`).
4. Follow the prompts: **Name → Location → Crop**.
5. You should see a confirmation screen and receive an SMS.

---

## 🗄️ View Registered Farmers

Visit `http://localhost:3000/farmers` in your browser (or use `curl`) to see all registered farmers:

```json
{
  "count": 1,
  "farmers": [
    {
      "id": 1,
      "name": "John Kamau",
      "phone": "+254712345678",
      "location": "Nakuru",
      "crop": "Maize",
      "registered_at": "2026-03-21 12:00:00"
    }
  ]
}
```

---

## 📁 Project Structure

```
ussd-farmer-registration/
├── src/
│   ├── server.js        # Express app + USSD endpoint
│   ├── ussdHandler.js   # Step-by-step USSD session logic
│   ├── db.js            # SQLite database (farmers.db)
│   └── smsService.js    # Africa's Talking SMS welcome message
├── farmers.db           # Auto-created SQLite database
├── .env.example         # Environment variable template
├── .env                 # Your local config (do NOT commit)
├── package.json
└── README.md
```

---

## ⚠️ Going Live (Production)

When you are ready to go live (not sandbox):
1. Change `AT_USERNAME` in `.env` to your **real Africa's Talking username**.
2. Replace `AT_API_KEY` with your **live API key**.
3. Use a real registered USSD shortcode.
4. Deploy to a server (e.g. Heroku, Railway, DigitalOcean) and update the AT callback URL.
5. Consider replacing SQLite with a production database (PostgreSQL or MySQL).
