# AI Based Smart Meal Planner (MERN Stack)

A neat, full-stack **MERN** web application (**MongoDB, Express.js, React.js, Node.js**) that helps users plan nutritious meals using ingredients already in their home pantry, prioritize expiring items to reduce food waste, and follow interactive step-by-step cooking instructions.

## Key Features

- **Dashboard**: Personalized greeting, daily nutrition progress rings (Calories, Protein, Carbs, Fat vs. targets), **Waste Saver** expiring-soon alerts, today's meal plan, and recent cooked meals.
- **AI Meal Studio**: Generates personalized meal recommendations by **meal type** (Breakfast, Lunch, Dinner, Snack), **cuisine**, **fitness goal**, **dietary preference**, and optional cravings/time limits. Shows ingredient match %, expiring items rescued, macro breakdown, and AI chef notes with smart substitutions.
  - Supports **Google Gemini API** (`GEMINI_API_KEY`) or **OpenAI API** (`OPENAI_API_KEY`) when configured.
  - Works out of the box with zero API keys using the built-in **Smart Culinary AI Engine** (multi-factor scoring across 25+ curated authentic recipes + dynamic custom bowl composition).
- **My Pantry (Full CRUD)**: Track available ingredients, quantities, units, categories, and expiry dates. Includes search, category/freshness filters, inline `+/-` quantity controls, 1-click staple chips, and a **Reset Demo Pantry** button.
- **Interactive Recipe & Cooking Mode**: Click any meal to open the recipe modal with a **serving scaler (`1x–4x`)**, pantry availability checklist, **step-by-step checklist**, built-in **countdown cooking timers** auto-detected from recipe steps, and an **"I Cooked This!"** action that logs macros and auto-deducts used ingredients from your pantry.
- **Weekly Meal Planner & Smart Shopping List**: Schedule meals across Mon–Sun, track planned calories & protein vs. daily targets, mark meals cooked, and view an auto-generated **Smart Shopping List** of missing ingredients across your planned meals.
- **Saved Recipes & Goals Profile**: Bookmark favorite recipes and customize calorie/protein/carb/fat goals (with 1-click fitness goal presets), dietary preferences, preferred cuisines, allergies, and max cook time.

## Architecture & Graceful Fallback

```text
d:\Karthik\IOMP\
├── package.json              # Convenience scripts
├── scripts/dev.js            # Runs backend + frontend dev servers together
├── server/                   # Node.js + Express.js + Mongoose backend
│   ├── server.js             # Entry point (serves API + built React dist)
│   ├── config/db.js          # MongoDB connection with automatic JSON fallback
│   ├── models/               # Mongoose schemas (PantryItem, UserProfile, MealPlan, SavedMeal, CookedLog)
│   ├── data/                 # Seed demo data & curated recipe knowledge base
│   ├── services/             # Unified storeService & aiMealService
│   └── routes/api.js         # REST API routes (/api/*)
└── client/                   # React.js + Vite frontend
    └── src/
        ├── api/client.js
        ├── components/       # Layout, MacroRing, MealCard, MealModal, Toast
        └── pages/            # Dashboard, Generator, Pantry, Planner, Saved, Profile
```

- **MongoDB ready**: Uses real Mongoose schemas & models. Set `MONGODB_URI` in `server/.env` (local MongoDB or MongoDB Atlas). If MongoDB is not running or unreachable, the backend automatically falls back to a persistent local JSON store (`server/data/store.json`) so the working model runs immediately.

## How to Run

### Option 1: Single Command (Production Build + Express Server)
```bash
npm start
```
Then open **http://localhost:5000**

### Option 2: Full Dev Mode (Express Watch + Vite Hot Reload)
```bash
npm run dev
```
- Frontend: **http://localhost:5173**
- Backend API: **http://localhost:5000/api**

### Optional `.env` Configuration
Copy `server/.env.example` to `server/.env` to connect MongoDB or enable live LLM recommendations:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/smart-meal-planner
GEMINI_API_KEY=your_gemini_api_key_here
```

## REST API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/status` | Database & AI engine mode |
| `GET` | `/api/dashboard` | Aggregated daily nutrition, expiring items & stats |
| `GET / PUT` | `/api/profile` | Read or update user goals & dietary preferences |
| `GET / POST` | `/api/pantry` | List or add pantry ingredients |
| `PUT / DELETE` | `/api/pantry/:id` | Update quantity/details or remove an item |
| `POST` | `/api/pantry/reset` | Restore default demo pantry & meal plan |
| `POST` | `/api/meals/generate` | Generate AI meal recommendations |
| `POST` | `/api/meals/cook` | Log cooked meal & optionally deduct pantry |
| `GET / POST` | `/api/plans` | List or schedule meal plan entries |
| `PATCH / DELETE` | `/api/plans/:id` | Mark meal cooked or delete entry |
| `GET / POST / DELETE` | `/api/saved` | Manage bookmarked recipes |
| `GET` | `/api/shopping-list` | Missing ingredients across planned meals |
