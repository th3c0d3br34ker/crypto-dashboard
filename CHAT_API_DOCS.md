# Chat Q&A Endpoint Documentation

## Overview
The Chat Q&A endpoint is a rule-based query parser that allows users to ask natural language questions about cryptocurrency prices and trends. It does NOT use an LLM - instead, it uses keyword matching and regex patterns to understand user intent.

## API Endpoint

**URL:** `POST /api/chat`

**Request Body:**
```json
{
  "query": "What is the price of Bitcoin?"
}
```

**Response:**
```json
{
  "response": "The current price of Bitcoin (BTC) is ₹..., with a 24h change of ...",
  "intent": "PRICE_QUERY",
  "coinId": "bitcoin"
}
```

## Supported Query Types

### 1. Price Queries
Ask for the current price and 24h change of a coin.

**Patterns:**
- "What is the price of Bitcoin?"
- "How much is Ethereum?"
- "Current price of Cardano"
- "Bitcoin price"

**Response includes:**
- Current price in rupees
- 24-hour percentage change
- Emoji indicators (📈 up, 📉 down, ➡️ no change)

### 2. Trend/History Queries
Ask for price trends over a specific time period.

**Patterns:**
- "Show me the 7-day trend of Ethereum"
- "What's the 30-day trend of Bitcoin?"
- "Display the 14-day chart of Cardano"
- "Trend of Ethereum" (defaults to 7 days)

**Response includes:**
- Minimum price over the period
- Maximum price over the period
- Price change percentage
- Trend direction (upward/downward)
- Number of data points available

### 3. General Queries
If the parser can't match a specific intent, it returns helpful guidance.

**Example responses:**
- "I can help you with cryptocurrency information. Try asking..."
- If coin not found: "I couldn't find a coin matching \"...\"."

## Rule-Based Parsing

### How It Works

1. **Query Normalization:** Convert query to lowercase for pattern matching
2. **Pattern Matching:** Check against regex patterns in order:
   - Trend patterns (looks for numbers like "7-day", "30-day", etc.)
   - Price patterns (looks for keywords like "price", "cost", "value")
3. **Coin Resolution:** Match the extracted coin name/symbol to database coins
4. **Data Retrieval:** Query the database based on intent
5. **Response Formatting:** Format data with emojis and currency symbols

### Pattern Examples

**Trend Detection:**
```regex
/(\d+)\s*-?\s*day\s+(?:trend|chart|history|price)\s+(?:of|for)\s+(\w+)/i
```
Matches: "7-day trend of Bitcoin", "14 day chart for Ethereum"

**Price Detection:**
```regex
/(?:what'?s? )?(?:the )?price\s+(?:of|for)\s+(\w+)/i
```
Matches: "What is the price of Bitcoin?", "price of Ethereum"

### Coin Name Resolution

1. Try exact symbol match (e.g., "btc" → Bitcoin)
2. Try partial name match (e.g., "bit" → Bitcoin, "eth" → Ethereum)
3. Try ID match (e.g., "bitcoin" → Bitcoin)
4. Return error if no match found

## Error Handling

- **Empty query:** Returns 400 status with message
- **Coin not found:** Returns friendly message with suggestions
- **Database error:** Returns 500 status with error message
- **Parsing failure:** Defaults to general query suggestions

## Example Conversations

### Example 1: Price Query
```
User: "What is the price of Bitcoin?"
Assistant: "The current price of Bitcoin (BTC) is ₹87,234.50, with a 24h change of +2.45% 📈."
```

### Example 2: Trend Query
```
User: "Show me the 30-day trend of Ethereum"
Assistant: "Ethereum (ETH) over the past 30 days:
• Min: ₹2,145.30
• Max: ₹2,899.75
• Change: +4.32% 📈
• Data points: 30"
```

### Example 3: Unrecognized Coin
```
User: "What is the price of Dogecoin?"
Assistant: "I couldn't find a coin matching "dogecoin". Try asking about Bitcoin, Ethereum, or other top cryptocurrencies."
```

## Implementation Details

### Files
- **API Route:** `app/api/chat/route.ts`
- **Server Action:** `lib/actions.ts` (askChat function)
- **UI Component:** `components/ChatPanel.tsx`

### Key Functions

- `parseQuery(query)` - Extracts intent, coin name, and parameters
- `findCoinByName(nameOrSymbol)` - Resolves coin in database
- `handlePriceQuery(coinId)` - Fetches and formats price data
- `handleTrendQuery(coinId, days)` - Fetches and formats trend data

### Performance Considerations

- Queries are NOT cached (as price/trend data is time-sensitive)
- Database queries use Drizzle ORM for type safety
- Pattern matching is O(n) where n = number of patterns
- Coin resolution is O(m) where m = number of coins in database

## Future Enhancements

- Add support for price comparisons ("Bitcoin vs Ethereum")
- Support for relative time ("What was Bitcoin last week?")
- Aggregated data queries ("Show top 5 gainers")
- More sophisticated NLP using available libraries
- Rate limiting and abuse prevention
- Query history and analytics
