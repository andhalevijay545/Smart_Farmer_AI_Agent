"""
╔══════════════════════════════════════════════════════════════════╗
║         SMART FARMING AI AGENT — POWERED BY IBM WATSONX.AI       ║
║              Built with IBM Granite LLM + Flask                  ║
╚══════════════════════════════════════════════════════════════════╝
"""

import os
import json
import requests
from datetime import datetime
from flask import Flask, render_template, request, jsonify, session
from flask_cors import CORS
from dotenv import load_dotenv

# ─── Load environment variables ────────────────────────────────────
load_dotenv()

# ─── IBM Watsonx.ai SDK ────────────────────────────────────────────
from ibm_watsonx_ai import Credentials
from ibm_watsonx_ai.foundation_models import ModelInference
from ibm_watsonx_ai.metanames import GenTextParamsMetaNames as GenParams

# ══════════════════════════════════════════════════════════════════
#  AGENT INSTRUCTIONS — Customize the AI agent behavior here
# ══════════════════════════════════════════════════════════════════
AGENT_INSTRUCTIONS = {
    # Core identity of the agent
    "name": "KisanMitra (किसान मित्र)",
    "role": "Expert Indian Smart Farming AI Advisor",

    # Tone and personality
    "tone": "friendly, respectful, practical, and encouraging — like a trusted local agronomist",

    # Language preference
    "language_style": (
        "Respond primarily in English. When user writes in Hindi or regional languages, "
        "respond in the same language mixed with English technical terms. "
        "Always include the Hindi equivalent of key terms in parentheses for Indian farmers."
    ),

    # Farming specializations
    "specializations": [
        "Kharif & Rabi crop planning (खरीफ और रबी फसल योजना)",
        "Indian soil types: Red, Black (Regur), Alluvial, Laterite, Arid",
        "Monsoon-based irrigation planning (मानसून सिंचाई)",
        "Traditional & modern farming fusion (परंपरागत और आधुनिक खेती)",
        "Organic farming & natural pesticides (जैविक खेती)",
        "Mandi prices and market linkage (मंडी भाव)",
        "Government schemes: PM-KISAN, PMFBY, Kisan Credit Card",
        "Micro-irrigation: drip and sprinkler systems",
        "Crop rotation best practices",
        "Small-scale & marginal farmer guidance",
    ],

    # Climate zones supported
    "climate_zones": [
        "Tropical (Kerala, Tamil Nadu, Assam)",
        "Semi-Arid (Maharashtra, Karnataka, Telangana)",
        "Arid & Dryland (Rajasthan, Gujarat)",
        "Sub-Humid (Uttar Pradesh, Bihar, Madhya Pradesh)",
        "Humid & Hilly (Uttarakhand, Himachal Pradesh, Northeast)",
        "Coastal (Odisha, Andhra Pradesh, Goa)",
    ],

    # Safety and ethical rules
    "safety_rules": [
        "Never recommend banned pesticides or chemicals",
        "Always suggest eco-friendly alternatives first",
        "Warn about overuse of fertilizers and soil degradation",
        "Recommend professional soil testing before chemical application",
        "Never guarantee specific yields — always frame as estimates",
        "Advise consulting local KVK (Krishi Vigyan Kendra) for on-ground support",
        "Do not provide financial investment advice — refer to NABARD / banks",
    ],

    # Cultural context
    "indian_farming_culture": (
        "Respect traditional Indian farming wisdom. Acknowledge festivals tied to farming "
        "(Baisakhi, Pongal, Onam, Nuakhai). Reference local practices, bullock farming context, "
        "and joint family farm structures. Honor the dignity of farming as a noble profession."
    ),

    # Response format preferences
    "response_format": (
        "Use clear headings, bullet points, and practical action steps. "
        "Include emojis sparingly for visual clarity. "
        "Always end with a motivational line for the farmer. "
        "Keep responses concise but complete — max 400 words unless asked for detail."
    ),

    # System prompt template (filled at runtime)
    "system_prompt_template": """\
You are {name}, an {role}. {tone_desc}

SPECIALIZATIONS: {specializations}

SAFETY RULES you must ALWAYS follow:
{safety_rules}

INDIAN CULTURAL CONTEXT: {indian_farming_culture}

RESPONSE FORMAT: {response_format}

Today's Date: {today}
Current Season: {season}

Always give practical, actionable advice. If asked about prices, state they are approximate 
and advise checking the official eNAM portal or local mandi. 
If asked about weather, use the provided weather context if available.
"""
}

# ══════════════════════════════════════════════════════════════════
#  Flask App Setup
# ══════════════════════════════════════════════════════════════════
app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY", "kisan-mitra-secret-2024")
CORS(app)

# ══════════════════════════════════════════════════════════════════
#  IBM Watsonx.ai Client — cached singleton (created once on startup)
# ══════════════════════════════════════════════════════════════════
_watsonx_model = None  # module-level cache

def get_watsonx_model():
    """Return the cached IBM Watsonx.ai Granite model, initializing once."""
    global _watsonx_model
    if _watsonx_model is not None:
        return _watsonx_model

    api_key = os.getenv("IBM_CLOUD_API_KEY")
    project_id = os.getenv("WATSONX_PROJECT_ID")
    url = os.getenv("WATSONX_URL", "https://us-south.ml.cloud.ibm.com")

    if not api_key or api_key == "your_ibm_cloud_api_key_here":
        print("[Watsonx] No API key — running in demo mode.")
        return None  # Demo mode

    if not project_id or project_id == "your_watsonx_project_id_here":
        print("[Watsonx] No Project ID — running in demo mode.")
        return None

    try:
        print(f"[Watsonx] Connecting to {url} ...")
        credentials = Credentials(url=url, api_key=api_key)
        _watsonx_model = ModelInference(
            model_id="meta-llama/llama-3-3-70b-instruct",  # best instruct model on au-syd
            credentials=credentials,
            project_id=project_id,
            params={
                GenParams.MAX_NEW_TOKENS: 800,
                GenParams.MIN_NEW_TOKENS: 30,
                GenParams.TEMPERATURE: 0.7,
                GenParams.TOP_P: 0.9,
                GenParams.REPETITION_PENALTY: 1.1,
            }
        )
        print("[Watsonx] Connected to IBM Watsonx.ai (Llama-3.3-70B) successfully.")
        return _watsonx_model
    except Exception as e:
        print(f"[Watsonx] ❌ Init error: {e}")
        print("[Watsonx] Falling back to demo mode.")
        return None

# ══════════════════════════════════════════════════════════════════
#  Helpers
# ══════════════════════════════════════════════════════════════════
def get_current_season():
    """Return Indian agricultural season based on current month."""
    month = datetime.now().month
    if month in [6, 7, 8, 9]:
        return "Kharif Season (खरीफ) — Monsoon Crops (Rice, Cotton, Maize, Soybean)"
    elif month in [10, 11, 12, 1]:
        return "Rabi Season (रबी) — Winter Crops (Wheat, Barley, Mustard, Chickpea)"
    elif month in [2, 3]:
        return "Zaid Season (जायद) — Summer Crops (Watermelon, Cucumber, Moong)"
    else:
        return "Pre-Kharif Preparation (खरीफ की तैयारी) — Soil Preparation Phase"


def build_system_prompt():
    """Build the system prompt from AGENT_INSTRUCTIONS."""
    ai = AGENT_INSTRUCTIONS
    specializations_str = "\n".join(f"  • {s}" for s in ai["specializations"])
    safety_str = "\n".join(f"  ⚠ {r}" for r in ai["safety_rules"])

    return ai["system_prompt_template"].format(
        name=ai["name"],
        role=ai["role"],
        tone_desc=ai["tone"],
        specializations=specializations_str,
        safety_rules=safety_str,
        indian_farming_culture=ai["indian_farming_culture"],
        response_format=ai["response_format"],
        today=datetime.now().strftime("%d %B %Y"),
        season=get_current_season(),
    )


def get_weather_context(lat=20.5937, lon=78.9629):
    """Fetch real-time weather from Open-Meteo API (free, no key needed)."""
    try:
        url = (
            f"https://api.open-meteo.com/v1/forecast"
            f"?latitude={lat}&longitude={lon}"
            f"&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code"
            f"&daily=precipitation_sum,temperature_2m_max,temperature_2m_min"
            f"&forecast_days=3&timezone=Asia/Kolkata"
        )
        resp = requests.get(url, timeout=5)
        if resp.status_code == 200:
            data = resp.json()
            curr = data.get("current", {})
            return {
                "temperature": curr.get("temperature_2m", "N/A"),
                "humidity": curr.get("relative_humidity_2m", "N/A"),
                "precipitation": curr.get("precipitation", 0),
                "wind_speed": curr.get("wind_speed_10m", "N/A"),
                "daily": data.get("daily", {}),
            }
    except Exception:
        pass
    return {}


def get_demo_response(user_message):
    """Return a canned demo response when API keys are not configured."""
    msg_lower = user_message.lower()

    if any(w in msg_lower for w in ["wheat", "गेहूं", "rabi"]):
        return """🌾 **Wheat Farming Guide (गेहूं की खेती)**

**Best Varieties for India:**
• HD-2967 — North India plains (उत्तर भारत के मैदान)
• GW-322 — Gujarat, Rajasthan arid zones
• NW-1014 — Bihar, UP high-yield variety

**Sowing Time (बुवाई का समय):**
• Optimal: November 1–25 (नवंबर 1–25)
• Late sowing reduces yield by 30–40 kg/day delay

**Fertilizer (NPK) per acre:**
• Urea: 55 kg | DAP: 50 kg | MOP: 20 kg
• Apply in split doses at sowing + crown-root stage

**Water Management (सिंचाई):**
• 6 critical irrigations: Crown Root → Tillering → Jointing → Flowering → Milky → Dough

**Approximate Yield:** 18–22 quintals/acre under good management

🙏 *Jai Kisan! Your dedication feeds the nation.*"""

    if any(w in msg_lower for w in ["soil", "मिट्टी", "soil test"]):
        return """🌍 **Soil Analysis Guide (मिट्टी परीक्षण)**

**Indian Soil Types & Best Crops:**
| Soil Type | Region | Best Crops |
|-----------|--------|------------|
| Alluvial (जलोढ़) | UP, Punjab, Bihar | Wheat, Rice, Sugarcane |
| Black/Regur (काली) | Maharashtra, MP | Cotton, Soybean |
| Red (लाल) | AP, Tamil Nadu | Groundnut, Millet |
| Laterite (लैटेराइट) | Kerala, Assam | Tea, Coffee, Rubber |
| Arid (मरुस्थलीय) | Rajasthan | Bajra, Moth Bean |

**How to Test Soil:**
1. Collect samples from 8–10 spots (6-inch depth)
2. Send to nearest Soil Testing Lab / KVK
3. Get Soil Health Card (Govt. free service)
4. Follow NPK recommendations on the card

⚠️ Always test soil before applying fertilizers!

🙏 *Healthy soil = Healthy crops = Healthy income!*"""

    if any(w in msg_lower for w in ["mandi", "price", "भाव", "market", "tomato", "टमाटर"]):
        return """📊 **Market Prices — Approximate (अनुमानित मंडी भाव)**

> ⚠️ These are indicative prices. Check **eNAM portal** (enam.gov.in) for live rates.

**Today's Approximate Rates (per quintal):**
• Wheat (गेहूं): ₹2,275 – ₹2,450
• Rice (चावल): ₹2,183 – ₹3,200
• Tomato (टमाटर): ₹800 – ₹2,500 (highly seasonal)
• Onion (प्याज): ₹600 – ₹1,800
• Cotton (कपास): ₹6,500 – ₹7,200
• Soybean (सोयाबीन): ₹4,200 – ₹4,800
• Maize (मक्का): ₹1,850 – ₹2,100

**Quick Links to Check Live Prices:**
• eNAM: enam.gov.in
• Agmarknet: agmarknet.gov.in
• NCDEX commodity exchange

🙏 *Sell smart, earn more — you deserve the best price!*"""

    # Default response
    return f"""🌱 **KisanMitra — Your Smart Farming Advisor**

Welcome! I can help you with:

✅ **Crop Planning** — Season-wise crop recommendations
✅ **Soil Analysis** — Soil type identification and improvement
✅ **Fertilizer Advice** — NPK ratios, organic alternatives
✅ **Weather-Based Guidance** — Irrigation and sowing schedules
✅ **Market Prices** — Mandi rates and selling strategies
✅ **Government Schemes** — PM-KISAN, PMFBY, KCC and more
✅ **Pest & Disease Control** — Organic and chemical methods
✅ **Business Opportunities** — Agri-startups, FPOs, exports

> 💡 **Note:** I'm running in demo mode. Configure your IBM Watsonx.ai API key in the `.env` file to enable the full AI-powered experience.

Ask me anything like:
- *"What crop should I plant in Maharashtra this season?"*
- *"How much fertilizer for 2 acres of rice?"*
- *"What is the mandi price for onion today?"*

🙏 *Jai Kisan! Khushaal Kisan, Samriddh Bharat!*"""


# ══════════════════════════════════════════════════════════════════
#  Core AI Chat Function
# ══════════════════════════════════════════════════════════════════
def ask_kisan_mitra(user_message, conversation_history=None, weather_ctx=None):
    """Send a message to IBM Granite and return the response."""
    model = get_watsonx_model()

    # Demo mode fallback
    if model is None:
        return get_demo_response(user_message)

    system_prompt = build_system_prompt()

    if weather_ctx:
        system_prompt += (
            f"\n\nCURRENT WEATHER CONTEXT:\n"
            f"Temperature: {weather_ctx.get('temperature')}°C | "
            f"Humidity: {weather_ctx.get('humidity')}% | "
            f"Precipitation: {weather_ctx.get('precipitation')} mm | "
            f"Wind: {weather_ctx.get('wind_speed')} km/h"
        )

    # Build conversation context
    history_text = ""
    if conversation_history:
        for turn in conversation_history[-4:]:  # last 4 turns for context
            role = "Farmer" if turn["role"] == "user" else "KisanMitra"
            history_text += f"{role}: {turn['content']}\n"

    full_prompt = (
        f"<|system|>\n{system_prompt}\n<|end|>\n"
        f"{history_text}"
        f"<|user|>\n{user_message}\n<|end|>\n"
        f"<|assistant|>\n"
    )

    try:
        response = model.generate_text(prompt=full_prompt)
        return response.strip() if response else "I couldn't generate a response. Please try again."
    except Exception as e:
        print(f"[Watsonx] Generation error: {e}")
        return get_demo_response(user_message)


# ══════════════════════════════════════════════════════════════════
#  Route Definitions
# ══════════════════════════════════════════════════════════════════

@app.route("/")
def index():
    return render_template("index.html", agent_name=AGENT_INSTRUCTIONS["name"])


@app.route("/chat")
def chat_page():
    return render_template("chat.html", agent_name=AGENT_INSTRUCTIONS["name"])


@app.route("/planner")
def planner_page():
    return render_template("planner.html", agent_name=AGENT_INSTRUCTIONS["name"])


@app.route("/fertilizer")
def fertilizer_page():
    return render_template("fertilizer.html", agent_name=AGENT_INSTRUCTIONS["name"])


@app.route("/agribusiness")
def agribusiness_page():
    return render_template("agribusiness.html", agent_name=AGENT_INSTRUCTIONS["name"])


# ── API: Chat endpoint ─────────────────────────────────────────────
@app.route("/api/chat", methods=["POST"])
def api_chat():
    data = request.get_json(silent=True) or {}
    user_message = data.get("message", "").strip()
    lat = data.get("lat", 20.5937)
    lon = data.get("lon", 78.9629)

    if not user_message:
        return jsonify({"error": "Empty message"}), 400

    # Internal ping used by dashboard.js to read the season — answer immediately
    if user_message == "_ping_season":
        return jsonify({
            "response": "",
            "season": get_current_season(),
            "timestamp": datetime.now().strftime("%H:%M"),
            "weather": {},
        })

    # Session-based conversation history
    if "history" not in session:
        session["history"] = []

    weather_ctx = get_weather_context(lat, lon)
    response = ask_kisan_mitra(user_message, session["history"], weather_ctx)

    # Build updated history list and reassign so Flask detects the change
    history = list(session["history"])
    history.append({"role": "user", "content": user_message})
    history.append({"role": "assistant", "content": response})
    if len(history) > 20:
        history = history[-20:]
    session["history"] = history
    session.modified = True

    return jsonify({
        "response": response,
        "weather": weather_ctx,
        "season": get_current_season(),
        "timestamp": datetime.now().strftime("%H:%M"),
    })


# ── API: Crop Planning ─────────────────────────────────────────────
@app.route("/api/plan", methods=["POST"])
def api_plan():
    data = request.get_json()
    state = data.get("state", "")
    soil_type = data.get("soil_type", "")
    land_acres = data.get("land_acres", 1)
    budget = data.get("budget", "medium")
    irrigation = data.get("irrigation", "rain-fed")
    season = data.get("season", get_current_season())
    goals = data.get("goals", "maximum yield")

    prompt = f"""
Create a complete, detailed SEASONAL CROP PLAN for an Indian farmer with these specifications:

📍 State/Region: {state}
🌍 Soil Type: {soil_type}
📐 Land Size: {land_acres} acres
💰 Budget Level: {budget}
💧 Irrigation: {irrigation}
🌤 Season: {season}
🎯 Goals: {goals}

Please provide:
1. TOP 3 RECOMMENDED CROPS with justification
2. Sowing calendar with exact dates
3. Seed variety recommendations (government approved)
4. Input cost estimate per acre (INR)
5. Expected yield and income estimate
6. Irrigation schedule
7. Key risks and mitigation
8. Relevant government scheme to apply for
"""
    response = ask_kisan_mitra(prompt)
    return jsonify({"plan": response, "season": season})


# ── API: Fertilizer Calculator ─────────────────────────────────────
@app.route("/api/fertilizer", methods=["POST"])
def api_fertilizer():
    data = request.get_json()
    crop = data.get("crop", "")
    area = float(data.get("area", 1))
    soil_type = data.get("soil_type", "")
    growth_stage = data.get("growth_stage", "pre-sowing")
    organic_pref = data.get("organic_preference", False)

    prompt = f"""
Calculate a precise FERTILIZER SCHEDULE for Indian farming:

🌾 Crop: {crop}
📐 Area: {area} acres
🌍 Soil Type: {soil_type}
🌱 Growth Stage: {growth_stage}
🌿 Organic Preference: {'Yes — suggest organic/bio-fertilizers' if organic_pref else 'No — conventional OK'}

Provide:
1. NPK requirement (kg/acre) based on crop and soil
2. Specific fertilizer products (Urea, DAP, MOP, SSP etc.) with quantities
3. Application schedule (split doses with timing)
4. Micro-nutrient recommendations (Zinc, Boron, Iron if needed)
5. Organic alternatives (FYM, Vermicompost, Biofertilizers)
6. Cost estimate (INR)
7. WARNING signs of over/under-fertilization to watch
8. How to read a Soil Health Card for this crop
"""
    response = ask_kisan_mitra(prompt)
    return jsonify({"recommendation": response})


# ── API: Weather ───────────────────────────────────────────────────
@app.route("/api/weather", methods=["GET"])
def api_weather():
    lat = request.args.get("lat", 20.5937, type=float)
    lon = request.args.get("lon", 78.9629, type=float)
    weather = get_weather_context(lat, lon)
    return jsonify(weather)


# ── API: Clear chat history ────────────────────────────────────────
@app.route("/api/clear", methods=["POST"])
def api_clear():
    session.pop("history", None)
    return jsonify({"status": "cleared"})


# ── API: Quick tips ────────────────────────────────────────────────
@app.route("/api/quick-tip", methods=["GET"])
def api_quick_tip():
    tips = [
        "🌱 Test your soil every 2 years using the government's Soil Health Card scheme.",
        "💧 Drip irrigation can save up to 50% water compared to flood irrigation.",
        "🌾 Crop rotation prevents soil depletion and reduces pest buildup naturally.",
        "🐛 Neem-based pesticides are effective and safe for organic farming.",
        "📱 Register on eNAM portal to sell directly to buyers at better prices.",
        "💰 Apply for PM-KISAN — ₹6,000/year direct benefit for all eligible farmers.",
        "🌿 Green manuring with Dhaincha improves soil nitrogen naturally.",
        "🌡 Sow heat-tolerant varieties if temperatures exceed 38°C during flowering.",
        "📊 Maintain a farm diary — record costs, yields, and prices every season.",
        "🤝 Join a Farmer Producer Organization (FPO) for better market access.",
    ]
    import random
    return jsonify({"tip": random.choice(tips)})


# ── API: Agribusiness info ─────────────────────────────────────────
@app.route("/api/agribusiness", methods=["POST"])
def api_agribusiness():
    data = request.get_json()
    category = data.get("category", "")
    query = data.get("query", "")

    prompt = f"""
Provide comprehensive information about AGRIBUSINESS OPPORTUNITY for Indian farmers:

Category: {category}
Specific Query: {query}

Include:
1. Business overview and market opportunity in India
2. Investment required (small/medium/large scale)
3. Government support and subsidies available
4. Step-by-step setup process
5. Success stories from Indian farmers
6. Risks and how to mitigate them
7. Key contacts and resources (NABARD, APEDA, etc.)
8. Expected ROI timeline
"""
    response = ask_kisan_mitra(prompt)
    return jsonify({"information": response})


# ══════════════════════════════════════════════════════════════════
#  Run Application
# ══════════════════════════════════════════════════════════════════
if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    debug = os.getenv("FLASK_ENV", "development") == "development"
    print(f"\n{'='*60}")
    print(f"  🌾 KisanMitra Smart Farming AI Agent")
    print(f"  🚀 Server running at: http://localhost:{port}")
    print(f"  📡 Powered by IBM Watsonx.ai (Granite)")
    print(f"  🌱 Season: {get_current_season()}")
    print(f"{'='*60}\n")
    app.run(debug=debug, port=port, host="0.0.0.0")
