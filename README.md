# Fullstack Crypto Dashboard

A full-stack Next.js application that functions as a self-contained data pipeline for cryptocurrency data.

## 📦 Tech Stack

- **Framework:** Next.js (Pages Router)
- **Runtime:** Bun
- **Database:** Supabase (PostgreSQL)
- **ORM:** Drizzle ORM
- **UI:** shadcn/ui components
- **Charts:** Recharts
- **Styling:** Tailwind CSS
- **Language:** TypeScript

## 🚀 Getting Started

### Prerequisites

- Bun 1.0+ ([install here](https://bun.sh))
- Supabase account with a PostgreSQL database

### Installation

1. Clone the repository and navigate to the project:

2. Install dependencies with Bun:
   ```bash
   bun install
   ```

3. Set up environment variables:
   ```bash
   cp .env.example .env.local
   ```
   
   Edit `.env.local` and add your Supabase connection string:
   ```
   DATABASE_URL=postgresql://user:password@host:5432/database
   ```

4. Create database schema:
   ```bash
   bun run db:push
   ```

5. Seed the database with initial data:
   ```bash
   bun run seed
   ```

6. Start the development server:
   ```bash
   bun run dev
   ```

7. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📚 API Endpoints


## 🗄️ Database Schema

## 🔧 Development Commands

```bash
# Development server
bun run dev

# Build for production
bun run build

# Start production server
bun start
```

## 🤖 Chat Assistant Features

The rule-based chat assistant recognizes:
- **Price queries:** "What is the price of Bitcoin?"
- **Trend queries:** "Show me the trend of Ethereum"
- **List queries:** "What are the top coins?"

The assistant uses the local database, not external APIs.

## 📋 Project Structure

```
├── pages/
│   ├── api/
│   │   ├── coins/
│   │   │   ├── index.ts          # GET /api/coins
│   │   │   └── [id]/
│   │   │       └── history.ts     # GET /api/coins/[id]/history
│   │   └── chat.ts                # POST /api/chat
│   └── index.tsx                  # Main dashboard page
├── styles/
│   └── globals.css                # Global styles
└── [config files]
```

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

## 📝 License

MIT

## 🙋 Support

For issues or questions, please create an issue in the repository.
