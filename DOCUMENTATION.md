# Farm Wise USSD System - Technical Documentation

## Overview
Farm Wise is a Node.js-based USSD application designed to facilitate farmer registration, deliver AI-generated agricultural guides, answer farming questions, and provide localized weather forecasts. The system interfaces directly with the **Africa's Talking API** for USSD session management and SMS delivery, and the **Groq API** (Llama 3.3 70B) for generating deep agricultural insights.

## System Architecture

The project is structured into modular service files located in the `src` directory. Each module handles a distinct responsibility, allowing the application to scale cleanly.

### 1. `server.js` (Main Entry Point)
The primary Express server that initializes the application. 
- **`/ussd`**: Receives POST requests from the Africa's Talking simulator/gateway. It passes the session data (`sessionId`, `phoneNumber`, `text`) directly into the `ussdHandler.js` state machine.
- **`/farmers`**: A simple GET endpoint used to view the list of successfully registered farmers in JSON format.

### 2. `ussdHandler.js` (Session State Machine)
The core logic engine for USSD interaction. It uses an in-memory session map to track the selected language and parses the concatenated `text` input (e.g., `1*1*joseph*machakos*mango`) to route users through the menus.
* **Level 1 (Language)**: Prompts the user to select English (1) or Kiswahili (2).
* **Level 2 (Main Menu)**: Offers Registration (1), Ask a Question (2), or Weather Forecast (3).
* **Level 3 (Sub-flows)**: 
  * *Registration*: Captures Name → Location → Produce. Saves to the DB, ends the USSD session, and triggers async SMS services for the Welcome Message and AI Guide.
  * *Q&A*: Captures a question, ends the session, and triggers the async AI Answer SMS.
  * *Weather*: Captures a location, ends the session, and triggers the async Weather Forecast SMS.

### 3. `aiService.js` (Groq API Integration)
Responsible for all generative AI tasks using the powerful `llama-3.3-70b-versatile` model via the Groq API.
- **`generateFarmingGuide()`**: Takes the farmer's produce and location and dynamically builds a prompt demanding deep detail on 6 agricultural phases (Preparation, Planting, Watering, Fertilisation, Pest Control, Harvesting). Configured with a high `max_tokens` (1200) to allow for 6000+ character guides without cut-offs.
- **`answerFarmingQuestion()`**: Provides concise, context-aware answers to specific farming questions, heavily leaning on SMS constraints.
- **Retry Logic**: Includes an exponential back-off mechanism (`withRetry`) to gracefully handle Rate Limit (HTTP 429) errors from the free Groq API tier.

### 4. `smsService.js` (Africa's Talking SMS)
Handles outbound communication to the farmer's mobile phone using the `africastalking` SDK.
- Functions exist for sending the Welcome SMS, AI Answers, Weather Forecasts, and the massive Farming Guide. 
- *Note:* The SDK automatically chunks enormous strings (like a 6000-character AI guide) into multiple standard SMS segments (UDH headers) before transmission.

### 5. `weatherService.js` (Weather API Integration)
Responsible for fetching localized weather data based on the farmer's inputted location. It formats the results cleanly for SMS delivery in either English or Kiswahili.

### 6. `db.js` (Persistence Layer)
A lightweight JSON-based data store.
- Appends newly registered farmer profiles (name, phone, location, produce) into a local `farmers.json` file. 

### 7. `i18n.js` (Internationalization)
The localization dictionary.
- Contains string mappings for every USSD prompt in both English (`en`) and Kiswahili (`sw`), allowing the `ussdHandler` to seamlessly swap menu languages based on the session state.

---

## Data Flow Example (Registration)
1. **Farmer dials USSD code**: AT gateway POSTs to `/ussd` with `text=""`.
2. **Server responds**: `ussdHandler` returns `CON Please select language...`
3. **Farmer replies '1'**: `ussdHandler` sets session to English, returns `CON Welcome to Farm Wise...`
4. **Farmer navigates registration**: Inputs Name, Location, Produce.
5. **Completion**: 
   - `ussdHandler` saves to `db.js`.
   - `ussdHandler` returns `END Registration successful`. (The USSD screen closes for the farmer).
   - Async Node event loop fires `sendWelcomeSMS` via `smsService.js`.
   - Async Node event loop contacts Groq via `aiService.js` yielding a massive 6000+ character string.
   - `smsService.js` fires the Farming Guide, which AT splits into ~38 concatenated SMS messages.
