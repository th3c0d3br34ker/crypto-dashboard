# Fullstack Crypto Dashboard

A full-stack Next.js application that functions as a **self-contained data pipeline** for cryptocurrency data. The application demonstrates clean separation of concerns with a one-time data ingestion from CoinGecko, persistence in Supabase, and consumption through a Next.js backend-for-frontend (BFF) pattern.

## 📦 Tech Stack

- **Framework:** Next.js (App Router)
- **Runtime:** Bun
- **Database:** Supabase (PostgreSQL)
- **ORM:** Drizzle ORM + Drizzle Kit
- **UI Components:** shadcn/ui
- **Charts:** Recharts
- **Styling:** Tailwind CSS
- **Language:** TypeScript

## 🚀 Getting Started

### Prerequisites

- **Bun 1.0+** ([install here](https://bun.sh))
- **Supabase account** with a PostgreSQL database ([sign up here](https://supabase.com))
- **Git** for cloning the repository

### Step-by-Step Setup

#### 1. Clone and Install Dependencies

```bash
git clone <repository-url>
cd crypto-dashboard
bun install
```

#### 2. Set Up Environment Variables

Create a `.env.local` file in the project root:

```bash
cp .env.example .env.local
```

Edit `.env.local` and add your Supabase credentials:

```env
# Your Supabase PostgreSQL connection string
# Format: postgresql://[user]:[password]@[host]:[port]/[database]
DATABASE_URL=postgresql://postgres:your-password@your-project.supabase.co:5432/postgres
```

**Where to find these credentials:**
1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Click **Settings** → **Database** → **Connection Pooling**
4. Copy the connection string (use the "URI" format)
5. Replace credentials in `.env.local`

#### 3. Initialize the Database Schema

Push the Drizzle schema to your Supabase database:

```bash
npx drizzle-kit push:pg
```

This command:
- Compares your local schema (`db/schema.ts`) with the remote database
- Creates/updates tables: `coins` and `historical_prices`
- Applies migrations automatically

**Note:** Drizzle Kit reads the `drizzle.config.ts` file for database configuration.

#### 4. (Optional) Install Additional shadcn Components

To add new shadcn/ui components to the project:

```bash
npx shadcn-ui@latest add component-name
```

Available components are already installed in `components/ui/`. To view or add more:

```bash
npx shadcn-ui@latest
```

Then select the components you want to add from the interactive menu.

#### 5. Seed the Database (One-Time)

Populate the database with historical cryptocurrency data from CoinGecko:

```bash
bun run seed
```

This script (`scripts/seedData.ts`):
- Fetches the top 10 cryptocurrencies from CoinGecko API
- Retrieves 30 days of historical price data
- Inserts data into the `coins` and `historical_prices` tables
- Should complete in 1-2 minutes

#### 6. Start the Development Server

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. You should see:
- **Coins Table:** Top 10 cryptocurrencies with current prices
- **Price Chart:** Interactive line chart showing historical trends
- **Chat Panel:** Rule-based assistant for cryptocurrency queries

## 📚 API Endpoints

All endpoints query the local Supabase database, **not** external APIs.

### `GET /api/coins`

Fetch all top cryptocurrencies.

**Response:**
```json
[
  {
    "id": "bitcoin",
    "name": "Bitcoin",
    "symbol": "btc",
    "image": "https://...",
    "currentPrice": "45000.50",
    "marketCap": "880000000000",
    "priceChangePercentage24h": "2.50",
    "volume24h": "25000000000"
  }
]
```

### `GET /api/coins/[id]/history`

Fetch historical price data for a specific coin (default: last 30 days).

**Parameters:**
- `id` (path): Coin ID (e.g., `bitcoin`, `ethereum`)
- `days` (query, optional): Number of days to fetch (default: 30, max: 365)

**Example:** `GET /api/coins/bitcoin/history?days=7`

**Response:**
```json
[
  {
    "timestamp": "2025-11-07T12:00:00Z",
    "price": "45000.50",
    "marketCap": "880000000000",
    "totalVolume": "25000000000"
  }
]
```

### `POST /api/chat`

Query the rule-based chat assistant for cryptocurrency information.

**Request:**
```json
{
  "query": "What is the price of Bitcoin?"
}
```

**Response:**
```json
{
  "response": "The current price of Bitcoin (BTC) is ₹45,000.50, with a 24h change of 📈 2.50%.",
  "intent": "PRICE_QUERY",
  "coinId": "bitcoin"
}
```

## 🗄️ Database Schema

The database consists of two primary tables defined in `db/schema.ts`:

### `coins` Table

Stores static metadata and current prices for the top 10 cryptocurrencies.

| Column | Type | Description |
|--------|------|-------------|
| `id` | TEXT (PK) | Unique coin identifier (e.g., `bitcoin`, `ethereum`) |
| `name` | TEXT | Full coin name (e.g., `Bitcoin`) |
| `symbol` | TEXT | Ticker symbol (e.g., `btc`) |
| `image` | TEXT | URL to coin logo |
| `currentPrice` | NUMERIC | Latest USD price |
| `marketCap` | NUMERIC | Total market capitalization |
| `marketCapRank` | INTEGER | Ranking by market cap |
| `volume24h` | NUMERIC | 24-hour trading volume |
| `priceChangePercentage24h` | NUMERIC | 24-hour price change (%) |
| `high24h` | NUMERIC | 24-hour high price |
| `low24h` | NUMERIC | 24-hour low price |
| `priceChange24h` | NUMERIC | 24-hour price change ($) |
| `lastUpdated` | TIMESTAMP | Last update timestamp |

### `historical_prices` Table

Time-series data for each coin's historical prices (one entry per day).

| Column | Type | Description |
|--------|------|-------------|
| `id` | SERIAL (PK) | Unique row identifier |
| `coinId` | TEXT (FK) | References `coins.id` |
| `timestamp` | TIMESTAMP | Date/time of the price point |
| `price` | NUMERIC | Price at this timestamp |
| `marketCap` | NUMERIC | Market cap at this timestamp |
| `totalVolume` | NUMERIC | Total volume at this timestamp |

**Relationships:**
- Foreign Key: `historical_prices.coinId` → `coins.id` (with `ON DELETE CASCADE`)
- Each coin can have multiple historical price entries
- Data is used for trend analysis and charting

## 🤖 Chat Assistant Logic

The chat assistant in `app/api/chat/route.ts` is a **rule-based parser** that does NOT use an LLM. It works by:

### 1. Intent Detection via Keyword Matching

The parser uses regex patterns to classify user queries into three intents:

#### **PRICE_QUERY** - Current Price Requests
Triggered by patterns like:
- `"What is the price of Bitcoin?"`
- `"How much is Ethereum?"`
- `"Bitcoin price"`
- `"Current price of Cardano"`

**Regex Patterns:**
```regex
/(?:what'?s? )?(?:the )?price\s+(?:of|for)\s+(\w+)/i
/(?:how much )?is\s+(\w+)/i
/(?:current )?price\s+(?:of|for)\s+(\w+)/i
/(\w+)\s+(?:price|cost|value)/i
```

**Processing:**
1. Extract coin name from the query
2. Query the `coins` table for current price
3. Return formatted response with 24-hour price change indicator (📈/📉/➡️)

#### **TREND_QUERY** - Historical Trend Requests
Triggered by patterns like:
- `"Show me the 7-day trend of Ethereum"`
- `"30-day chart of Bitcoin"`
- `"Trend of Cardano"`
- `"What's the 14-day price movement of Ripple?"`

**Regex Patterns:**
```regex
/(?:show me )?(?:the )?(\d+)\s*-?\s*day\s+(?:trend|chart|history|price|movement)\s+(?:of|for)\s+(\w+)/i
/(?:trend|chart|history|movement|performance)\s+(?:of|for)\s+(\w+)/i
```

**Processing:**
1. Extract coin name and number of days (default: 7 days)
2. Clamp days between 1 and 365
3. Query `historical_prices` table for the requested period
4. Calculate min, max, start, end prices and percent change
5. Return formatted response with trend indicator

#### **GENERAL_QUERY** - Unrecognized Queries
When no patterns match, the assistant suggests common query formats.

### 2. Coin Name Resolution

The `findCoinByName()` function matches user input to database coins:

1. **Exact Symbol Match:** Check if input matches a coin's symbol (e.g., `btc` → Bitcoin)
2. **Partial Name Match:** Check if input is contained in a coin's name or ID
3. **Fallback:** Return `null` if no match found

### 3. Query Execution

- **Price queries** fetch one row from `coins` table
- **Trend queries** fetch multiple rows from `historical_prices` table, ordered by timestamp, and compute statistics
- All queries use **Drizzle ORM** (type-safe), never raw SQL

### 4. Response Formatting

- Prices are formatted as currency (₹ with 2 decimal places)
- Percent changes are calculated and displayed with trend emojis
- Responses include coin name and symbol for clarity

### Example Query Flow

```
User: "What is the 14-day trend of Ethereum?"
     ↓
Parser: Matches TREND_QUERY pattern, extracts: coinName="ethereum", days=14
     ↓
Resolution: Finds coin ID "ethereum" in database
     ↓
Query: SELECT * FROM historical_prices WHERE coin_id='ethereum' ORDER BY timestamp DESC LIMIT 14
     ↓
Calculation: Min/max/change over 14 days
     ↓
Response: "Ethereum (ETH) over the past 14 days:
          • Min: ₹2,450.00
          • Max: ₹2,650.00
          • Change: +8.16% 📈
          • Data points: 14"
```

## 🔧 Development Commands

```bash
# Start development server (with hot reload)
bun run dev

# Build for production
bun run build

# Start production server
bun start

# Seed database with crypto data (one-time)
bun run seed

# Push Drizzle schema to database
npx drizzle-kit push:pg

# Generate Drizzle migrations (manual)
npx drizzle-kit generate:pg

# Open Drizzle Studio (database GUI)
npx drizzle-kit studio
```

## 🏗️ Project Structure

```
crypto-dashboard/
├── app/
│   ├── layout.tsx                 # Root layout
│   ├── page.tsx                   # Main dashboard page
│   └── api/
│       ├── coins/
│       │   ├── route.ts           # GET /api/coins
│       │   └── [id]/
│       │       └── history/
│       │           └── route.ts   # GET /api/coins/[id]/history
│       └── chat/
│           └── route.ts           # POST /api/chat
├── components/
│   ├── Dashboard.tsx              # Main dashboard layout
│   ├── CoinsTable.tsx             # Coins table component
│   ├── CoinChart.tsx              # Price chart component
│   ├── ChatPanel.tsx              # Chat interface
│   ├── ai-elements/               # AI/chat UI helpers
│   └── ui/                        # shadcn/ui components
├── db/
│   └── schema.ts                  # Drizzle ORM schema
├── lib/
│   ├── db.ts                      # Database client initialization
│   ├── actions.ts                 # Server actions
│   └── utils.ts                   # Utility functions
├── scripts/
│   ├── seedData.ts                # Database seeding script
│   ├── testDbConnection.ts        # Test database connection
│   └── testGetDb.ts               # Test database queries
├── styles/
│   └── globals.css                # Global Tailwind CSS
├── drizzle.config.ts              # Drizzle configuration
├── next.config.js                 # Next.js configuration
├── tailwind.config.ts             # Tailwind CSS configuration
├── package.json                   # Dependencies and scripts
└── README.md                       # This file
```

## 🔒 Architecture Principles

This application follows a **Backend-for-Frontend (BFF)** pattern:

```
CoinGecko API
     ↓
seedData.ts (one-time)
     ↓
Supabase Database (our source of truth)
     ↓
Next.js API Routes
     ↓
React Components (Dashboard, Table, Chart, Chat)
```

**Key Rules:**
1. ✅ Frontend components query **only** Next.js API routes
2. ✅ API routes query **only** the local Supabase database via Drizzle ORM
3. ❌ Frontend never directly queries CoinGecko or Supabase
4. ❌ External APIs are only used during the seeding process
5. ✅ Chat assistant is rule-based (regex/keyword matching), not LLM-powered

## 🤝 Contributing

When adding new features:
- Maintain the BFF pattern (frontend → API → database)
- Use Drizzle ORM for all database queries
- Add new shadcn/ui components via `npx shadcn-ui@latest add`
- Write TypeScript for type safety
- Test API endpoints with Bruno (included in `bruno.docs/`)

## 📝 Troubleshooting

### Database Connection Issues

**Error:** `connect ECONNREFUSED 127.0.0.1:5432`

**Solution:**
1. Verify `DATABASE_URL` in `.env.local`
2. Check Supabase project is running
3. Ensure IP whitelist includes your machine

### Schema Mismatch

**Error:** `relation "coins" does not exist`

**Solution:**
```bash
npx drizzle-kit push:pg
```

### Chat Assistant Not Responding

**Solution:**
1. Verify database is seeded: `bun run seed`
2. Check API response: `curl http://localhost:3000/api/coins`
3. Test chat endpoint: See `CHAT_API_DOCS.md`

## 📖 Additional Documentation

- **API Documentation:** See `CHAT_API_DOCS.md`
- **API Testing:** See `bruno.docs/` for Bruno API collection
- **Database Schema:** Run `npx drizzle-kit studio` to visualize schema

## 📄 License

This project is provided as-is for educational purposes.

## ⚙️ Environment Variables

```
DATABASE_URL=postgresql://user:password@host:5432/database
NEXT_PUBLIC_COINGECKO_API=https://api.coingecko.com/api/v3
```

## 🚨 Important Architectural Rules

1. **The Firewall:** Frontend components MUST NOT directly query Supabase or CoinGecko. All data flows through Next.js API routes.

2. **Single Source of Truth:** The local Supabase database is the authoritative source. Once data is seeded, the frontend and backend query only the local database.

3. **Type Safety:** All database interactions use Drizzle ORM. Raw SQL strings are forbidden.

4. **Schema Management:** Use `drizzle-kit push:pg` to manage database schema—this is the only tool for schema updates.

## ℹ️ Assumptions & Limitations

### Assumptions

1. **CoinGecko API Availability:** The seeding script assumes CoinGecko API is publicly accessible and responsive. If the API is down, seeding will fail.

2. **Historical Data Completeness:** The seed script fetches the top 10 coins by market cap and assumes CoinGecko provides 30 days of historical data for each coin.

3. **Stable Network Connection:** The seeding process requires a stable internet connection to fetch data from CoinGecko (typically takes 1-2 minutes).

4. **PostgreSQL Version:** Supabase uses PostgreSQL 15+. The Drizzle schema uses standard PostgreSQL features compatible with these versions.

5. **Single Database Instance:** The application assumes one Supabase PostgreSQL database. Multiple databases or read replicas are not currently supported.

6. **Timezone Handling:** All timestamps are stored in UTC with timezone information. Frontend displays use system local time via JavaScript.

### Limitations

1. **Real-Time Data:** The dashboard shows historical data last updated during seeding. Real-time price updates require periodically re-running `bun run seed` or implementing a cron job (not included).

2. **Chat Assistant - Rule-Based Only:** The chat assistant uses regex pattern matching, not AI/LLM. It cannot:
   - Understand complex natural language variations
   - Answer questions outside the predefined patterns
   - Learn from user feedback
   - Handle misspellings or typos gracefully

3. **Limited Coin Coverage:** Only the top 10 cryptocurrencies are seeded. To add more coins, modify the `seedData.ts` script and re-seed.

4. **Historical Data Window:** Only 30 days of historical data is stored per coin. Older data is not available for analysis.

5. **Concurrent Requests:** The current API doesn't implement rate limiting or concurrent request handling. High-load scenarios may cause performance degradation.

6. **Offline Mode:** The application requires a live database connection. Offline mode is not supported.

7. **Data Accuracy:** Prices are accurate as of the last seeding time. Manual users should re-seed before relying on critical price comparisons.

8. **Browser Compatibility:** The UI uses modern JavaScript features (ES2020+). Legacy browser support (IE11, older Safari) is not guaranteed.

### Performance Characteristics

- **First Load:** ~500ms (fetches 10 coins from `/api/coins`)
- **Chart Load:** ~200-300ms (fetches 30 historical points from `/api/coins/[id]/history`)
- **Chat Query:** ~100-200ms (regex parsing + single database query)
- **Seeding Process:** ~1-2 minutes (depends on CoinGecko API response time)

## 📄 License

MIT

---

> Made with ❤️ by th3c0d3br34ker and Claude Haiku 4.5
