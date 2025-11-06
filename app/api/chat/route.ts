import { coins, historicalPrices } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { db } from "@/lib/db";

interface ChatRequest {
	query: string;
}

interface ChatResponse {
	response: string;
	intent: "PRICE_QUERY" | "TREND_QUERY" | "GENERAL_QUERY";
	coinId?: string;
	daysRequested?: number;
}

/**
 * Rule-based parser to extract intent, coin name, and days from user query
 */
function parseQuery(query: string): {
	intent: "PRICE_QUERY" | "TREND_QUERY" | "GENERAL_QUERY";
	coinName: string | null;
	days: number;
} {
	// Trend/History query patterns
	const trendPatterns = [
		/(?:show me )?(?:the )?(\d+)\s*-?\s*day\s+(?:trend|chart|history|price|movement)\s+(?:of|for)\s+(\w+)/i,
		/(?:what'?s? )?(?:the )?(\d+)\s*-?\s*day\s+(?:trend|chart|history|price|movement)\s+(?:of|for)\s+(\w+)/i,
		/(?:show|display|give)\s+(?:me )?(?:the )?(?:trend|chart|history|price|movement)\s+(?:of|for)\s+(\w+)\s+(?:for|over)\s+(\d+)\s*-?\s*days?/i,
		/(?:trend|chart|history|movement|performance)\s+(?:of|for)\s+(\w+)/i,
	];

	for (const pattern of trendPatterns) {
		const match = query.match(pattern);
		if (match) {
			// Try to extract days and coin name in different orders
			let days = 7; // default
			let coinName: string | null = null;

			if (match[1] && !Number.isNaN(Number(match[1]))) {
				days = Number(match[1]);
				coinName = match[2] || null;
			} else if (match[2] && !Number.isNaN(Number(match[2]))) {
				days = Number(match[2]);
				coinName = match[1] || null;
			} else if (match[1]) {
				coinName = match[1];
			}

			if (coinName) {
				return {
					intent: "TREND_QUERY",
					coinName: coinName.toLowerCase(),
					days: Math.max(1, Math.min(days, 365)), // Clamp between 1-365 days
				};
			}
		}
	}

	// Price query patterns
	const pricePatterns = [
		/(?:what'?s? )?(?:the )?price\s+(?:of|for)\s+(\w+)/i,
		/(?:how much )?is\s+(\w+)/i,
		/(?:current )?price\s+(?:of|for)\s+(\w+)/i,
		/(\w+)\s+(?:price|cost|value)/i,
	];

	for (const pattern of pricePatterns) {
		const match = query.match(pattern);
		if (match?.[1]) {
			return {
				intent: "PRICE_QUERY",
				coinName: match[1].toLowerCase(),
				days: 1,
			};
		}
	}

	// If no patterns match, treat as general query
	return {
		intent: "GENERAL_QUERY",
		coinName: null,
		days: 7,
	};
}

/**
 * Find coin in database by partial name or symbol
 */
async function findCoinByName(
	nameOrSymbol: string,
): Promise<{ id: string; name: string; symbol: string } | null> {
	const searchTerm = nameOrSymbol.toLowerCase();

	// First, try exact match on symbol
	const bySymbol = await db
		.select({ id: coins.id, name: coins.name, symbol: coins.symbol })
		.from(coins)
		.where(eq(coins.symbol, searchTerm))
		.limit(1);

	if (bySymbol.length > 0) {
		return bySymbol[0];
	}

	// Try to find by partial name match
	const coinList = await db
		.select({ id: coins.id, name: coins.name, symbol: coins.symbol })
		.from(coins);

	const found = coinList.find(
		(c) =>
			c.name.toLowerCase().includes(searchTerm) ||
			c.id.toLowerCase().includes(searchTerm),
	);

	return found || null;
}

/**
 * Format currency value
 */
function formatPrice(price: string | null): string {
	if (!price) return "N/A";
	const num = parseFloat(price);
	return `₹${num.toLocaleString("en-IN", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	})}`;
}

/**
 * Handle price query
 */
async function handlePriceQuery(coinId: string): Promise<string> {
	const coin = await db
		.select({
			id: coins.id,
			name: coins.name,
			symbol: coins.symbol,
			currentPrice: coins.currentPrice,
			priceChangePercentage24h: coins.priceChangePercentage24h,
		})
		.from(coins)
		.where(eq(coins.id, coinId))
		.limit(1);

	if (coin.length === 0) {
		return `I couldn't find ${coinId} in the database.`;
	}

	const c = coin[0];
	const price = formatPrice(c.currentPrice);
	const change = parseFloat(c.priceChangePercentage24h || "0");
	const changeStr = `${change > 0 ? "📈" : change < 0 ? "📉" : "➡️"} ${Math.abs(change).toFixed(2)}%`;

	return `The current price of ${c.name} (${c.symbol.toUpperCase()}) is ${price}, with a 24h change of ${changeStr}.`;
}

/**
 * Handle trend query
 */
async function handleTrendQuery(coinId: string, days: number): Promise<string> {
	const coin = await db
		.select({ id: coins.id, name: coins.name, symbol: coins.symbol })
		.from(coins)
		.where(eq(coins.id, coinId))
		.limit(1);

	if (coin.length === 0) {
		return `I couldn't find ${coinId} in the database.`;
	}

	const c = coin[0];

	// Fetch historical prices for the requested period
	const history = await db
		.select({
			timestamp: historicalPrices.timestamp,
			price: historicalPrices.price,
		})
		.from(historicalPrices)
		.where(eq(historicalPrices.coinId, coinId))
		.orderBy(desc(historicalPrices.timestamp))
		.limit(days);

	if (history.length === 0) {
		return `No historical data available for ${c.name} for the past ${days} days.`;
	}

	history.reverse(); // chronological order

	const prices = history.map((h) => parseFloat(h.price || "0"));
	const minPrice = Math.min(...prices);
	const maxPrice = Math.max(...prices);
	const startPrice = prices[0];
	const endPrice = prices[prices.length - 1];
	const priceChange = endPrice - startPrice;
	const percentChange = ((priceChange / startPrice) * 100).toFixed(2);

	const trend = endPrice > startPrice ? "📈 upward" : "📉 downward";

	return (
		`${c.name} (${c.symbol.toUpperCase()}) over the past ${days} days:\n` +
		`• Min: ${formatPrice(minPrice.toString())}\n` +
		`• Max: ${formatPrice(maxPrice.toString())}\n` +
		`• Change: ${priceChange > 0 ? "+" : ""}${percentChange}% ${trend}\n` +
		`• Data points: ${history.length}`
	);
}

export async function POST(
	req: NextRequest,
): Promise<NextResponse<ChatResponse>> {
	try {
		const body = (await req.json()) as ChatRequest;
		const { query } = body;

		if (!query || query.trim().length === 0) {
			return NextResponse.json(
				{
					response: "Please ask a question about cryptocurrencies.",
					intent: "GENERAL_QUERY",
				},
				{ status: 400 },
			);
		}

		// Parse the query
		const { intent, coinName, days } = parseQuery(query);

		// Handle general query
		if (intent === "GENERAL_QUERY" || !coinName) {
			return NextResponse.json({
				response:
					"I can help you with cryptocurrency information. Try asking:\n" +
					"• 'What is the price of Bitcoin?'\n" +
					"• 'Show me the 7-day trend of Ethereum'\n" +
					"• '30-day trend of Cardano'",
				intent: "GENERAL_QUERY",
			});
		}

		// Find the coin
		const foundCoin = await findCoinByName(coinName);
		if (!foundCoin) {
			return NextResponse.json({
				response: `I couldn't find a coin matching "${coinName}". Try asking about Bitcoin, Ethereum, or other top cryptocurrencies.`,
				intent: "GENERAL_QUERY",
			});
		}

		// Handle price query
		if (intent === "PRICE_QUERY") {
			const response = await handlePriceQuery(foundCoin.id);
			return NextResponse.json({
				response,
				intent: "PRICE_QUERY",
				coinId: foundCoin.id,
			});
		}

		// Handle trend query
		if (intent === "TREND_QUERY") {
			const response = await handleTrendQuery(foundCoin.id, days);
			return NextResponse.json({
				response,
				intent: "TREND_QUERY",
				coinId: foundCoin.id,
				daysRequested: days,
			});
		}

		return NextResponse.json({
			response: "I didn't understand that query. Please try again.",
			intent: "GENERAL_QUERY",
		});
	} catch (error) {
		console.error("Chat API error:", error);
		return NextResponse.json(
			{
				response:
					"Sorry, there was an error processing your query. Please try again.",
				intent: "GENERAL_QUERY",
			},
			{ status: 500 },
		);
	}
}
