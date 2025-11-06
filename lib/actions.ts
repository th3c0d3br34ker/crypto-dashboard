"use server";

import { coins, historicalPrices } from "@/db/schema";
import { db } from "@/lib/db";
import { desc, eq } from "drizzle-orm";
import type { Coin, HistoricalPrice } from "@/db/schema";

/**
 * Fetch all coins (top 10 by default)
 * Directly queries the database instead of calling an API route
 */
export async function fetchCoins(limit: number = 10): Promise<Coin[]> {
	try {
		const result = await db
			.select()
			.from(coins)
			.orderBy(desc(coins.marketCapRank))
			.limit(limit);

		return result;
	} catch (error) {
		console.error("Error fetching coins:", error);
		return [];
	}
}

/**
 * Fetch historical price data for a specific coin
 * Directly queries the database instead of calling an API route
 */
export async function fetchCoinHistory(
	coinId: string,
	limit: number = 30,
): Promise<HistoricalPrice[]> {
	try {
		const result = await db
			.select()
			.from(historicalPrices)
			.where(eq(historicalPrices.coinId, coinId))
			.orderBy(desc(historicalPrices.timestamp))
			.limit(limit);

		return result.reverse(); // Reverse to get chronological order
	} catch (error) {
		console.error(`Error fetching history for ${coinId}:`, error);
		return [];
	}
}

/**
 * Send a query to the chat/Q&A endpoint
 * This is a server action that directly processes the query
 */
export interface ChatResponse {
	response: string;
	intent: "PRICE_QUERY" | "TREND_QUERY" | "GENERAL_QUERY";
	coinId?: string;
	daysRequested?: number;
}

/**
 * Simple rule-based query parser (moved from API route)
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
			let days = 7;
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

			return { intent: "TREND_QUERY", coinName, days };
		}
	}

	// Price query patterns
	const pricePatterns = [
		/(?:what'?s? )?(?:the )?(?:current )?price\s+(?:of|for)\s+(\w+)/i,
		/how much (?:is|does)\s+(\w+)\s+(?:cost|worth)/i,
		/(\w+)\s+(?:price|cost|worth)/i,
	];

	for (const pattern of pricePatterns) {
		const match = query.match(pattern);
		if (match) {
			return { intent: "PRICE_QUERY", coinName: match[1], days: 1 };
		}
	}

	return { intent: "GENERAL_QUERY", coinName: null, days: 0 };
}

/**
 * Normalize coin name to match database ID (e.g., "Bitcoin" → "bitcoin")
 */
function normalizeCoinName(name: string): string {
	return name.toLowerCase().trim();
}

export async function askChat(query: string): Promise<ChatResponse> {
	try {
		const { intent, coinName, days } = parseQuery(query);

		if (intent === "PRICE_QUERY" && coinName) {
			const coinId = normalizeCoinName(coinName);
			const coin = await db
				.select()
				.from(coins)
				.where(eq(coins.id, coinId))
				.limit(1);

			if (coin.length > 0) {
				const price = coin[0].currentPrice;
				return {
					response: `The price of ${coin[0].name} is $${price || "N/A"}.`,
					intent: "PRICE_QUERY",
					coinId,
				};
			}

			return {
				response: `I couldn't find information about ${coinName}.`,
				intent: "PRICE_QUERY",
			};
		}

		if (intent === "TREND_QUERY" && coinName) {
			const coinId = normalizeCoinName(coinName);
			const coin = await db
				.select()
				.from(coins)
				.where(eq(coins.id, coinId))
				.limit(1);

			if (coin.length > 0) {
				return {
					response: `Here's the ${days}-day trend for ${coin[0].name}.`,
					intent: "TREND_QUERY",
					coinId,
					daysRequested: days,
				};
			}

			return {
				response: `I couldn't find information about ${coinName}.`,
				intent: "TREND_QUERY",
			};
		}

		return {
			response:
				"I can help you with coin prices and trends. Try asking 'What is the price of Bitcoin?' or 'Show me the 7-day trend of Ethereum.'",
			intent: "GENERAL_QUERY",
		};
	} catch (error) {
		console.error("Error processing chat query:", error);
		return {
			response: "Sorry, there was an error processing your query.",
			intent: "GENERAL_QUERY",
		};
	}
}
