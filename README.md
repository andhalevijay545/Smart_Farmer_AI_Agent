# 🌾 KisanMitra — Smart Farming AI Agent
### *किसान मित्र · Powered by IBM Watsonx.ai (Granite)*

> **Problem Statement No. 9** — AI Agent for Smart Farming Advice  
> Uses IBM Cloud Lite / IBM Granite AI (mandatory technology)

---

## 📋 Table of Contents
1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Quick Start](#quick-start)
5. [IBM Watsonx.ai Setup](#ibm-watsonxai-setup)
6. [Customizing the Agent](#customizing-the-agent)
7. [API Reference](#api-reference)
8. [Deployment](#deployment)
9. [Screenshots](#screenshots)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🤖 **AI Chat Advisor** | Hindi + English chat powered by IBM Granite LLM |
| 📅 **Crop Planner** | Season/soil/region-aware AI crop plans |
| 🧪 **Fertilizer Calculator** | NPK ratios, split-dose schedules, organic options |
| 🏢 **Agri-Business Hub** | 16+ business categories — FPO, dairy, exports, processing |
| 🌤️ **Live Weather** | Real-time weather from Open-Meteo API (free, no key needed) |
| 📊 **Mandi Prices** | Indicative mandi rates + eNAM / Agmarknet links |
| 🌙 **Dark Mode** | Full dark/light theme with system preference detection |
| 📱 **Mobile Responsive** | Works on phones, tablets, and desktops |
| 🇮🇳 **Indian Agriculture Focus** | All 29 states, 6 soil types, Kharif/Rabi/Zaid seasons |
| 🔒 **Demo Mode** | Works without API keys (shows sample responses) |

---

## 🛠️ Tech Stack

```
Backend  : Python 3.10+, Flask 3.0, IBM Watsonx.ai SDK (ibm-watsonx-ai)
AI Model : IBM Granite 13B Chat v2 (ibm/granite-13b-chat-v2)
Frontend : HTML5, Bootstrap 5.3, Vanilla JS, Custom CSS
Weather  : Open-Meteo API (free, no key required)
Deploy   : Gunicorn + any Python hosting (Render, Railway, IBM Code Engine)
```

---

## 📁 Project Structure

```
Smart Farming AI Agent/
├── app.py                    ← Main Flask app + AGENT_INSTRUCTIONS
├── requirements.txt          ← Python dependencies
├── .env.example              ← Environment variable template
├── .env                      ← Your actual secrets (DO NOT COMMIT)
├── README.md                 ← This file
├── static/
│   ├── css/
│   │   └── style.css         ← All styles, dark mode, animations
│   └── js/
│       ├── main.js           ← Shared: theme toggle, markdown renderer
│       ├── dashboard.js      ← Dashboard weather & quick-ask
│       ├── chat.js           ← Chat UI & real-time messaging
│       ├── planner.js        ← Crop planner form & output
│       ├── fertilizer.js     ← Fertilizer calculator
│       └── agribusiness.js   ← Business hub logic
└── templates/
    ├── base.html             ← Shared layout, navbar, footer
    ├── index.html            ← Dashboard (home page)
    ├── chat.html             ← AI Chat interface
    ├── planner.html          ← Crop planning form
    ├── fertilizer.html       ← Fertilizer calculator
    └── agribusiness.html     ← Agri-business hub
```

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10 or higher
- pip (Python package manager)
- IBM Cloud account (free tier works!)

### Step 1 — Clone / Download the project
```bash
# Navigate to the project directory
cd "Smart Farming AI Agent"
```

### Step 2 — Create a virtual environment
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS / Linux
python3 -m venv venv
source venv/bin/activate
```

### Step 3 — Install dependencies
```bash
pip install -r requirements.txt
```

### Step 4 — Configure environment variables
```bash
# Copy the template
copy .env.example .env        # Windows
cp .env.example .env          # macOS/Linux

# Edit .env with your values (see IBM Watsonx.ai Setup below)
```

### Step 5 — Run the application
```bash
python app.py
```

Visit **http://localhost:5000** in your browser. 🎉

> **Demo Mode**: If you haven't added IBM API keys yet, the app runs in demo mode with
> pre-built responses. Add keys to unlock the full IBM Granite AI experience.

---

## 🔑 IBM Watsonx.ai Setup

### Step 1 — Create IBM Cloud Account
1. Go to [https://cloud.ibm.com](https://cloud.ibm.com)
2. Sign up for a **free Lite account** (no credit card required)

### Step 2 — Get your API Key
1. Go to **Manage → Access (IAM) → API Keys**
2. Click **"Create an IBM Cloud API key"**
3. Copy the key — you'll need it in `.env`

### Step 3 — Create a Watsonx.ai Project
1. Go to [https://dataplatform.cloud.ibm.com/wx](https://dataplatform.cloud.ibm.com/wx)
2. Click **"New project"** → Select **"Create an empty project"**
3. After creation, go to **Manage → General**
4. Copy your **Project ID**

### Step 4 — Update .env file
```env
IBM_CLOUD_API_KEY=your_actual_api_key_here
WATSONX_PROJECT_ID=your_project_id_here
WATSONX_URL=https://us-south.ml.cloud.ibm.com
SECRET_KEY=any-strong-random-string-here
```

### Region URLs
| Region | URL |
|--------|-----|
| US South (Dallas) | `https://us-south.ml.cloud.ibm.com` |
| EU (Frankfurt) | `https://eu-de.ml.cloud.ibm.com` |
| AP (Tokyo) | `https://jp-tok.ml.cloud.ibm.com` |

---

## 🎛️ Customizing the Agent

The **`AGENT_INSTRUCTIONS`** dictionary in [`app.py`](app.py) is your single control panel to customize everything:

```python
# In app.py — line ~25
AGENT_INSTRUCTIONS = {
    "name": "KisanMitra (किसान मित्र)",     # Change agent name
    "role": "Expert Indian Smart Farming AI Advisor",

    # ✏️ Modify tone:
    "tone": "friendly, respectful, practical...",

    # ✏️ Add/remove specializations:
    "specializations": [
        "Kharif & Rabi crop planning",
        "Indian soil types",
        # ... add your own
    ],

    # ✏️ Customize safety rules:
    "safety_rules": [
        "Never recommend banned pesticides",
        # ... add region-specific rules
    ],

    # ✏️ Adjust cultural context:
    "indian_farming_culture": "...",

    # ✏️ Change response format:
    "response_format": "Use bullet points...",
}
```

### Common Customizations

**Change to a regional language focus:**
```python
"language_style": "Respond in Marathi with English technical terms...",
```

**Focus on a specific crop:**
```python
"specializations": ["Cotton farming expertise", "Vidarbha region cotton varieties"],
```

**Change AI model** (in `get_watsonx_model()`):
```python
model_id="ibm/granite-20b-multilingual"  # For better Hindi support
```

---

## 📡 API Reference

All endpoints return JSON.

### `POST /api/chat`
Chat with KisanMitra AI.
```json
Request:  { "message": "Best crop for black soil?", "lat": 21.1, "lon": 79.1 }
Response: { "response": "...", "weather": {...}, "season": "...", "timestamp": "14:30" }
```

### `POST /api/plan`
Generate a crop plan.
```json
Request:  { "state": "Maharashtra", "soil_type": "Black", "land_acres": 3,
            "season": "Kharif", "irrigation": "drip", "budget": "medium", "goals": "max yield" }
Response: { "plan": "...", "season": "..." }
```

### `POST /api/fertilizer`
Calculate fertilizer requirements.
```json
Request:  { "crop": "Cotton", "area": 2, "soil_type": "Black",
            "growth_stage": "pre-sowing", "organic_preference": false }
Response: { "recommendation": "..." }
```

### `GET /api/weather?lat=X&lon=Y`
Get current weather data.
```json
Response: { "temperature": 32, "humidity": 68, "precipitation": 2.5, "wind_speed": 12 }
```

### `POST /api/agribusiness`
Get agri-business guide.
```json
Request:  { "category": "Dairy Farming", "query": "How to start dairy farming?" }
Response: { "information": "..." }
```

### `GET /api/quick-tip`
Get a random farming tip.
```json
Response: { "tip": "💧 Drip irrigation can save up to 50% water..." }
```

### `POST /api/clear`
Clear conversation history.
```json
Response: { "status": "cleared" }
```

---

## 🚢 Deployment

### Option 1 — Local Development (already covered above)

### Option 2 — Render.com (Free tier available)
1. Push code to GitHub
2. Create new **Web Service** on [render.com](https://render.com)
3. Set **Build Command**: `pip install -r requirements.txt`
4. Set **Start Command**: `gunicorn app:app --bind 0.0.0.0:$PORT`
5. Add environment variables from `.env`

### Option 3 — Railway.app
```bash
# Install Railway CLI
npm i -g @railway/cli

railway login
railway init
railway up
railway env set IBM_CLOUD_API_KEY=... WATSONX_PROJECT_ID=... SECRET_KEY=...
```

### Option 4 — IBM Code Engine (IBM Cloud)
```bash
# Install IBM Cloud CLI
ibmcloud login
ibmcloud ce project create --name kisan-mitra
ibmcloud ce app create --name kisan-mitra-app \
  --image your-docker-image \
  --env IBM_CLOUD_API_KEY=... \
  --env WATSONX_PROJECT_ID=...
```

### Option 5 — Docker
```dockerfile
# Dockerfile (create in project root)
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
EXPOSE 5000
CMD ["gunicorn", "app:app", "--bind", "0.0.0.0:5000", "--workers", "2"]
```
```bash
docker build -t kisan-mitra .
docker run -p 5000:5000 --env-file .env kisan-mitra
```

### Production checklist
- [ ] Set `FLASK_ENV=production` in `.env`
- [ ] Set a strong random `SECRET_KEY`
- [ ] Use `gunicorn` instead of Flask dev server
- [ ] Enable HTTPS on your hosting platform
- [ ] Never commit `.env` to git (already in `.gitignore` if you add it)

---

## 🛡️ Security Notes

- **Never commit `.env`** — add it to `.gitignore`
- The IBM API key gives access to your IBM Cloud account — treat it like a password
- Session data is stored server-side using Flask sessions
- All AI responses go through safety rules defined in `AGENT_INSTRUCTIONS`

---

## 📞 Support Resources

| Resource | Link |
|----------|------|
| IBM Watsonx.ai Docs | https://ibm.com/docs/watsonx-ai |
| IBM Granite Models | https://research.ibm.com/blog/granite-language-models |
| ICAR Official | https://icar.org.in |
| eNAM Market | https://enam.gov.in |
| PM-KISAN Portal | https://pmkisan.gov.in |
| KVK Network | https://kvk.icar.gov.in |
| NABARD | https://nabard.org |
| APEDA Exports | https://apeda.gov.in |

---

## 📄 License
MIT License — Free to use, modify, and distribute.

---

*🙏 Jai Kisan! Khushaal Kisan, Samriddh Bharat!*  
*Built with ❤️ using IBM Watsonx.ai (Granite) + Flask*
