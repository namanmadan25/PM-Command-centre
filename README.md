# 🏎️ PM Command Center — PVZ2

> A centralized Product Manager intelligence platform for **Plants vs Zombies 2** (or any live mobile game). Consolidates game KPIs, live ops monitoring, community sentiment, forecast tracking, and ecosystem signals into one daily operating console.

---

## 📸 Overview

The PM Command Center is a **Next.js 15** web application that replaces the daily context-switching between Tableau, Snowflake, Excel forecasts, Reddit, Sensor Tower, and Slack. It is designed to be the single dashboard a Product Manager opens every morning.

### Pages at a glance

| Page | Route | What it shows |
|---|---|---|
| **Home** | `/dashboard` | KPI cards, Forecast YTD widget, Reddit feed, Industry news, YouTube gaming feed |
| **Daily Metrics** | `/metrics` | LTS events, Revenue Attribution WoW, Ad Metrics WoW, detailed KPI charts |
| **Forecast** | `/forecast` | Excel upload, Plan vs Actual comparison, variance charts |
| **Community** | `/community` | Reddit top posts, sentiment, keyword trends |
| **Gaming Industry** | `/industry` | RSS news feed + YouTube gaming intelligence |
| **Dashboards** | `/dashboards` | Embedded Redash / Tableau links & previews |
| **Ext. Signals** | `/external` | Sensor Tower rankings, app store reviews, competitor intel |
| **Business Review** | `/business-review` | Weekly Business Review (WBR) table powered by Google Sheets |
| **Settings** | `/settings` | Control Center — all API keys, feature flags, UI preferences |

---

## 🛠️ Tech Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| **Next.js** | 15.3.x | App framework (App Router, API Routes, SSR) |
| **React** | 19 | UI rendering |
| **TypeScript** | 5 | Type safety throughout |
| **TailwindCSS** | 3.4 | Utility-first styling |
| **Recharts** | 2.13 | KPI sparklines, trend charts, WoW bar charts |
| **TanStack Table** | 8.20 | Data-dense WoW tables, LTS event tables |
| **Framer Motion** | 11 | Animated transitions, card reveals |
| **Lucide React** | 0.468 | Icon system |
| **cmdk** | 1.0 | `⌘K` command palette |
| **date-fns** | 4.1 | Date math (week bucketing, WoW ranges) |
| **Radix UI** | various | Accessible primitives (Tabs, Dialog, Dropdown, Tooltip…) |

### Backend / API Layer
All backend logic lives inside **Next.js API Routes** (`/app/api/`). No separate server needed.

| Route | Purpose |
|---|---|
| `/api/snowflake` | Proxies Snowflake SQL queries via `snowflake-sdk` |
| `/api/redash` | Fetches query results from a self-hosted Redash instance |
| `/api/reddit` | Reddit OAuth — fetches top posts from a subreddit |
| `/api/sensor-tower` | Sensor Tower API proxy (rankings, downloads, revenue) |
| `/api/st-reviews` | Sensor Tower app reviews |
| `/api/sheets` | Google Sheets read via Service Account (WBR data) |
| `/api/fetch-rss` | Server-side RSS aggregator for industry news |
| `/api/youtube-gaming` | YouTube Data API v3 — gaming video discovery + scoring |
| `/api/industry-feed` | Combined industry feed orchestrator |
| `/api/copilot` | AI assistant proxy (Gemini / other LLM) |
| `/api/settings` | Read/write `settings.json` |
| `/api/firebase` | Firebase integration (optional alerts) |

### Data Sources
| Source | What it provides |
|---|---|
| **Snowflake** | Core KPIs, DAU, Revenue, Ad Revenue, MTX, LTS event metrics, Revenue Attribution |
| **Redash** | Pre-built query results (actuals for Plan vs Actual comparison) |
| **Google Sheets** | Weekly Business Review data (Installs, DAU, Gross Revenue) |
| **Reddit API** | Community posts, upvotes, sentiment from game subreddit |
| **Sensor Tower API** | App store rankings, download estimates, revenue estimates |
| **YouTube Data API v3** | Gaming content discovery with confidence scoring |
| **RSS Feeds** | Polygon, IGN, GameSpot, Pocket Gamer, Mobile Gamer, TechCrunch |
| **Excel (XLSX)** | Forecast upload — Plan vs Actual comparison |
| **Google Gemini** | AI Copilot (natural language insights, anomaly summaries) |

---

## 📂 Project Structure

```
pm-command-center/
├── app/
│   ├── (dashboard)/           # All authenticated pages
│   │   ├── dashboard/         # Home page
│   │   ├── metrics/           # Daily Metrics (LTS, Rev Attrib, Ad Metrics)
│   │   ├── forecast/          # Forecast upload & Plan vs Actual
│   │   ├── community/         # Reddit intelligence
│   │   ├── industry/          # Gaming industry news & YouTube
│   │   ├── dashboards/        # Embedded Redash/Tableau hub
│   │   ├── external/          # Sensor Tower & app store
│   │   ├── business-review/   # Weekly Business Review
│   │   └── settings/          # Control Center
│   ├── api/                   # Next.js API Routes (backend proxies)
│   ├── globals.css            # Design tokens & global styles
│   └── layout.tsx             # Root layout (fonts, metadata)
│
├── components/
│   ├── layout/
│   │   ├── DashboardLayout.tsx  # Shell with sidebar + topnav
│   │   ├── Sidebar.tsx          # Navigation sidebar
│   │   ├── TopNav.tsx           # Header bar (search, bell, user menu)
│   │   └── CommandPalette.tsx   # ⌘K search overlay
│   ├── modules/               # Page-level feature modules
│   │   ├── dashboard/         # Home widgets
│   │   ├── metrics/           # DailyMetricsModule, AdMetricsSection
│   │   ├── forecast/          # Forecast upload & chart modules
│   │   ├── community/         # Reddit feed components
│   │   ├── external/          # Sensor Tower panels
│   │   ├── industry/          # News + YouTube panels
│   │   └── snowflake/         # Query workspace
│   ├── ui/                    # Shared primitive components
│   └── widgets/               # Reusable dashboard widgets (KPI cards etc.)
│
├── hooks/                     # Custom React hooks (data fetching)
│   ├── useSnowflakeKPIs.ts    # Core KPI data from Snowflake
│   ├── useSnowflakeRevAttrib.ts # Revenue Attribution WoW data
│   ├── useAdMetrics.ts        # Ad Metrics from Snowflake
│   ├── useLTS.ts              # Live Tournament Series event data
│   ├── useForecastYTD.ts      # Forecast YTD widget data
│   ├── useRedashActuals.ts    # Redash plan-vs-actual data
│   ├── useReddit.ts           # Reddit community feed
│   ├── useSensorTower.ts      # Sensor Tower rankings
│   ├── useSTReviews.ts        # App store reviews
│   ├── useIndustryFeed.ts     # Industry news + YouTube
│   ├── useYouTubeGaming.ts    # YouTube gaming intelligence
│   ├── useAppSettings.ts      # settings.json reader
│   └── useFirebase.ts         # Firebase integration
│
├── lib/
│   ├── snowflake.ts           # Snowflake connection pool
│   ├── dataCache.ts           # In-memory TTL cache (prevents re-fetches)
│   ├── appSettings.ts         # Settings read/write helpers
│   ├── serverSettings.ts      # Server-side settings (API keys)
│   ├── utils.ts               # General utilities
│   ├── wbrUtils.ts            # WBR table data processing
│   ├── yt-*.ts                # YouTube scoring, tagging, filtering logic
│   ├── types/                 # Shared TypeScript interfaces
│   └── services/              # Service-layer wrappers
│       ├── forecast.ts        # Excel forecast parser (SheetJS)
│       └── forecast-ea.ts     # EA-specific forecast format parser
│
├── store/                     # (Zustand or Context state if needed)
├── public/
│   └── PvZ2/                  # Game art assets (logo, hero art)
│       ├── pvz2-logo.jpg
│       └── pvz2-hero.png
│
├── settings.json              # ⚠️ Runtime config — API keys, game IDs (gitignored)
├── .env.local                 # ⚠️ Environment variables (gitignored)
├── next.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

---

## ⚙️ Setup

### Prerequisites
- **Node.js** 18+ (LTS recommended)
- **npm** 9+
- A **Snowflake** account with credentials (or mocked data for dev)
- (Optional) Reddit developer app, Sensor Tower API key, Google Cloud service account

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd pm-command-center
npm install
```

### 2. Create Environment File

Create `.env.local` in the project root. This file is gitignored and never committed.

```env
# Snowflake — required for KPI data
SNOWFLAKE_ACCOUNT=your_account.region
SNOWFLAKE_USERNAME=your_username
SNOWFLAKE_PASSWORD=your_password
SNOWFLAKE_DATABASE=your_database
SNOWFLAKE_WAREHOUSE=your_warehouse
SNOWFLAKE_SCHEMA=your_schema
SNOWFLAKE_ROLE=your_role

# Reddit OAuth — required for community tab
REDDIT_CLIENT_ID=your_client_id
REDDIT_CLIENT_SECRET=your_client_secret

# Sensor Tower — required for external signals tab
SENSOR_TOWER_API_KEY=your_api_key

# YouTube Data API v3 — required for industry/gaming feed
YOUTUBE_API_KEY=your_api_key

# (Optional) Firebase — for alert notifications
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=your_service_account_email
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

### 3. Configure `settings.json`

The runtime config lives in `settings.json` (gitignored). This stores your game-specific settings, API tokens for data sources that support UI-based configuration, and UI preferences. On first run, the file will be created with defaults. You can also configure everything via the **Settings → Control Center** page in the UI.

Key fields to configure:

```jsonc
{
  "gameSettings": {
    "mainGameName": "Your Game Name",
    "gameIosId": "YOUR_APP_STORE_ID",           // Apple App Store numeric ID
    "gameAndroidId": "com.your.package.name",   // Google Play package name
    "subreddit": "yoursubreddit",                // Without r/
    "redashQueryId": "128",                      // Redash query ID for actuals
    "forecastYtdStart": "2026-01-01"             // Start of your fiscal year
  }
}
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app runs on port 3000 by default.

### 5. Build for Production

```bash
npm run build
npm run start
```

---

## 🔌 Data Source Configuration

### Snowflake

The app connects to Snowflake using the `snowflake-sdk` Node.js package via a backend API route. All SQL runs server-side — credentials are never exposed to the browser.

**Required Snowflake tables / views:**

| Table/View | Used for |
|---|---|
| A table with daily KPIs | DAU, Revenue, MTX Revenue, Ad Revenue, Conversion, ARPDAU, Installs, Spenders |
| A Revenue Attribution table | Channel-level revenue breakdown for WoW analysis |
| An Ad Metrics table | Ad impressions, eCPM, ad revenue by placement |
| LTS event data | Live Tournament Series event schedules and performance |

Update the SQL queries in `hooks/useSnowflakeKPIs.ts`, `hooks/useSnowflakeRevAttrib.ts`, `hooks/useAdMetrics.ts`, and `hooks/useLTS.ts` to match your schema.

**Date column format:** The app handles both `YYYY-MM-DD` ISO strings and `YYYYMMDD` integer/string formats automatically.

### Redash (Plan vs Actual)

Configure your self-hosted Redash instance URL and query ID in Settings → Control Center. The actuals flow from Redash query results into the Forecast comparison view. Set:

```jsonc
"redashQueryId": "128"   // Your query ID in settings.json
```

Set the Redash URL + API key in Settings UI or directly in `settings.json` under the `redash` block.

### Google Sheets (Weekly Business Review)

Used to power the Business Review tab. Requires a **Google Cloud Service Account** with Sheets API access.

1. Create a project in [Google Cloud Console](https://console.cloud.google.com)
2. Enable the **Google Sheets API**
3. Create a Service Account and download the JSON key
4. Share your Google Sheet with the service account email
5. Configure in Settings UI or in `settings.json`:

```jsonc
"googleSheets": {
  "enabled": true,
  "spreadsheetId": "YOUR_SPREADSHEET_ID",
  "sheetName": "YourSheetTabName",
  "serviceAccountEmail": "your-sa@project.iam.gserviceaccount.com",
  "serviceAccountKey": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
}
```

### Reddit

Uses Reddit's OAuth2 API (no user login required — uses "application only" auth).

1. Go to [reddit.com/prefs/apps](https://www.reddit.com/prefs/apps)
2. Create a **script** type app
3. Add `REDDIT_CLIENT_ID` and `REDDIT_CLIENT_SECRET` to `.env.local`
4. Set your `subreddit` in `settings.json` game settings

### Sensor Tower

Sensor Tower has a paid API. Obtain your API key from your Sensor Tower account and add it to `.env.local` as `SENSOR_TOWER_API_KEY`. Then set your game's iOS and Android IDs in Settings.

### YouTube Gaming Feed

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Enable the **YouTube Data API v3**
3. Create an API key (restrict to YouTube Data API)
4. Add to `.env.local` as `YOUTUBE_API_KEY`

Configure relevance scoring thresholds, trusted channels, and blocked keywords in **Settings → Control Center → YouTube**.

### AI Copilot (Gemini)

The AI assistant uses **Google Gemini** by default (can be swapped for any OpenAI-compatible API).

1. Get a [Google Gemini API key](https://aistudio.google.com/app/apikey)
2. Configure in Settings UI under the Copilot section:

```jsonc
"copilot": {
  "enabled": true,
  "provider": "gemini",
  "apiKey": "YOUR_GEMINI_API_KEY",
  "model": "gemini-2.5-flash"
}
```

### Excel Forecast Upload

No configuration needed. Go to **Forecast** tab → Upload your Excel file. The parser supports:
- Multi-tab workbooks
- Standard EA forecast format (metric rows × date columns)
- Auto-detection of metric columns (Revenue, MTX, DAU, Installs, etc.)

---

## 🎮 Adapting for a Different Game

The dashboard is designed to be **game-agnostic**. Here's what to change for your title:

### 1. Game Identifiers (`settings.json`)

```jsonc
"gameSettings": {
  "mainGameName": "My Game",
  "gameIosId": "1234567890",              // App Store ID
  "gameAndroidId": "com.studio.mygame",   // Play Store package
  "subreddit": "mygame",                   // Subreddit name
  "redashQueryId": "42",                   // Your Redash query
  "forecastYtdStart": "2026-01-01"
}
```

### 2. Snowflake SQL Queries

Update the SQL in these hooks to match your data warehouse schema:

| Hook | What to update |
|---|---|
| `hooks/useSnowflakeKPIs.ts` | Table name, date column, KPI column names |
| `hooks/useSnowflakeRevAttrib.ts` | Revenue attribution table and channel column |
| `hooks/useAdMetrics.ts` | Ad metrics table, placement columns |
| `hooks/useLTS.ts` | Event calendar / LTS event table |

### 3. KPI Labels

KPI card labels and metric names are defined in `components/modules/metrics/DailyMetricsModule.tsx` and `components/widgets/`. Search for metric name strings (`"DAU"`, `"MTX Revenue"`, etc.) and update to match your game's terminology.

### 4. Competitors (`settings.json`)

```jsonc
"competitors": [
  {
    "id": "competitor1",
    "name": "Rival Game",
    "iosId": "APP_STORE_ID",
    "androidId": "com.rival.game",
    "category": "Direct"
  }
]
```

### 5. Branding / Assets

- Replace images in `public/PvZ2/` with your game's artwork
- Update the sidebar season card in `components/layout/Sidebar.tsx`
- Update app name in `app/layout.tsx` metadata
- Adjust accent color in Settings → UI Preferences

### 6. Industry RSS Feeds

Add/remove RSS sources in **Settings → Control Center → Coverage Sources** or directly in `settings.json` under `coverageSources`.

---

## 🔑 Key Architectural Decisions

### In-Memory Caching (`lib/dataCache.ts`)
All Snowflake and external API responses are cached in-memory with a TTL (default 5 minutes for KPIs, longer for less volatile data). Cache keys include version suffixes (e.g., `snowflake-kpis-v3`) — bump the version when data shape changes to bust stale cache.

### Settings as JSON (`settings.json`)
Runtime configuration (API keys, game IDs, feature flags) is stored in a server-side JSON file rather than a database. This keeps the app self-contained with zero database dependency for config. The file is gitignored and written via the `/api/settings` route.

### Week Bucketing (Sun–Sat)
The WoW (Week over Week) tables use **Sunday–Saturday** week cycles, matching the game's business review cycle. The `getSundayOf()` helper snaps any date to its containing Sunday by subtracting `date.getUTCDay()` days.

### Server-Side API Proxies
All third-party API calls (Snowflake, Reddit, Sensor Tower, YouTube) happen in Next.js API routes. The browser never sees credentials. The frontend only calls `/api/*` routes.

---

## 🧩 Feature Flags

Toggle features in `settings.json` under `debug.featureFlags` or in Settings → Control Center:

```jsonc
"debug": {
  "featureFlags": {
    "enableAIInsights": false,    // AI-generated anomaly summaries
    "enableExperiments": false,   // A/B experiment tracking
    "enableBetaExports": false,   // CSV/Markdown export presets
    "enableDebugPanel": false     // Developer debug overlay
  }
}
```

---

## 📋 Available Scripts

```bash
npm run dev       # Start development server (http://localhost:3000)
npm run build     # Production build
npm run start     # Start production server
npm run lint      # ESLint
npm run setup     # Create required directories (run once after clone)
```

---

## 🔐 Security Notes

- `settings.json` and `.env.local` are **gitignored** — never commit them
- Snowflake credentials live only in `.env.local` (server environment)
- Google service account keys in `settings.json` are server-side only
- All third-party API calls are proxied through `/api/` routes
- No credentials are ever sent to the browser client

---

## 📦 Dependencies Summary

```
next@15              — App framework
react@19             — UI
typescript@5         — Type safety
tailwindcss@3        — Styling
recharts@2           — Charts
@tanstack/react-table — Data tables
framer-motion@11     — Animations
lucide-react         — Icons
cmdk@1               — Command palette
date-fns@4           — Date utilities
snowflake-sdk@2      — Snowflake connectivity
xlsx@0.18            — Excel file parsing
@google-cloud/bigquery — Google Sheets/BigQuery integration
@radix-ui/*          — Accessible UI primitives
```

---

## 🗺️ Roadmap / Future Scope

- [ ] AI-generated weekly narrative summaries
- [ ] Natural language Snowflake queries ("show me DAU for last 30 days")
- [ ] Automated anomaly detection & alerting
- [ ] Multi-game support
- [ ] EA SSO / OAuth authentication
- [ ] Cohort analysis module
- [ ] A/B experiment tracking
- [ ] Slack integration for digest delivery
- [ ] Mobile-responsive layout

---

## 📄 License

Internal tool — not for public distribution.

---

*Built with ❤️ for the PvZ2 PM team.*
