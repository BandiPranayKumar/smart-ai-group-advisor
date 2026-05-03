# 🧠 Smart AI Group Advisor

> A stateless, real-time AI system powered by **Google Gemini API** — no database required!

## ✨ Features

| Feature | Description |
|---|---|
| 👥 **Group Formation** | AI creates balanced, compatible student groups |
| 📊 **Group Analysis** | Deep-dive health check of team dynamics |
| 📋 **Task Distribution** | Smart assignment based on member strengths |
| 🕵️ **Anonymous Feedback** ⭐ | Transforms harsh feedback into professional suggestions |
| 🔮 **Conflict Predictor** | Proactively detects and prevents team conflicts |
| 🕵️‍♂️ **Effort Detection** | Uncovers hidden contributors and workload imbalance |
| 🎯 **Career Guidance** | Personalized roadmap, project ideas, team recommendations |

## 🚀 Quick Start

### 1. Get Your Gemini API Key
Visit [Google AI Studio](https://aistudio.google.com/app/apikey) and create a free API key.

### 2. Configure Environment
Edit `backend/.env`:
```
GEMINI_API_KEY=your_actual_api_key_here
PORT=3000
```

### 3. Install Dependencies
```bash
cd backend
npm install
```

### 4. Start the Server
```bash
npm start
```

### 5. Open in Browser
Visit: **http://localhost:3000**

## 📁 Project Structure

```
smart-ai-group-advisor/
│
├── backend/
│   ├── server.js              # Express server
│   ├── routes/
│   │   └── api.js             # API route definitions
│   ├── controllers/
│   │   └── geminiController.js # Gemini AI logic + prompts
│   └── .env                   # API key (not committed)
│
├── frontend/
│   ├── index.html             # Main UI
│   ├── style.css              # Premium dark-mode styles
│   └── script.js              # Frontend logic
│
└── README.md
```

## 🗣️ Viva Talking Points

> **"This is a stateless AI system where all intelligence is handled by Gemini API in real-time."**

- **Why no database?** All data is processed in real-time using Gemini API, making the system lightweight, fast, and stateless. No storage = no privacy concerns.
- **How AI works?** User inputs a prompt → backend packages it → sends to Gemini → returns structured response → frontend displays it.
- **How Gemini is used?** Via the `generativelanguage.googleapis.com` REST API using the `gemini-1.5-flash` model for fast, accurate responses.

## 🌟 Star Feature: Anonymous Feedback Transformer

Users enter harsh, blunt, or even rude feedback → Gemini AI transforms it into a polite, professional, constructive suggestion while preserving the original message.

**Example:**
- Input: *"This person does nothing and just copies everyone's work."*
- Output: *"It would be valuable to see more independent contributions from this team member, including original code and problem-solving. Collaborating to build their skills could significantly improve the group's overall output."*
