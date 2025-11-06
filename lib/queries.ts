/**
 * Common database queries shared between server actions and API routes
 * This file contains all reusable database operations that don't depend on
 * Next.js specific concepts (like NextResponse)
 */

import type { Coin, HistoricalPrice } from "@/db/schema";
import { coins, historicalPrices } from "@/db/schema";
import { db } from "@/lib/db";
import { desc, eq } from "drizzle-orm";

/**
 * Fetch all coins sorted by market cap rank
 * @param limit - Number of coins to return (default: 10)
 * @returns Array of coins
 */
export async function queryCoins(limit: number = 10): Promise<Coin[]> {
	try {
		const result = await db
			.select()
			.from(coins)
			.orderBy(desc(coins.marketCapRank))
			.limit(limit);

		return result;
	} catch (error) {
		console.error("Error querying coins:", error);
		throw new Error("Failed to fetch coins from database");
	}
}

/**
 * Fetch historical price data for a specific coin
 * @param coinId - The coin ID (e.g., "bitcoin")
 * @param limit - Number of records to return (default: 30)
 * @returns Array of historical prices in chronological order
 */
export async function queryCoinHistory(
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
		console.error(`Error querying history for ${coinId}:`, error);
		throw new Error(`Failed to fetch history for coin ${coinId}`);
	}
}

/**
 * Find a coin by ID
 * @param coinId - The coin ID (e.g., "bitcoin")
 * @returns The coin object or null if not found
 */
export async function queryCoinById(coinId: string): Promise<Coin | null> {
	try {
		const result = await db
			.select()
			.from(coins)
			.where(eq(coins.id, coinId))
			.limit(1);

		return result.length > 0 ? result[0] : null;
	} catch (error) {
		console.error(`Error querying coin ${coinId}:`, error);
		throw new Error(`Failed to fetch coin ${coinId}`);
	}
}

/**
 * Find a coin by partial name or symbol match
 * @param searchTerm - Name or symbol to search for
 * @returns The coin object or null if not found
 */
export async function queryCoinByNameOrSymbol(
	searchTerm: string,
): Promise<Coin | null> {
	try {
		const term = searchTerm.toLowerCase().trim();

		// First, try exact symbol match (most specific)
		const bySymbol = await db
			.select()
			.from(coins)
			.where(eq(coins.symbol, term))
			.limit(1);

		if (bySymbol.length > 0) {
			return bySymbol[0];
		}

		// Then try exact ID match
		const byId = await db
			.select()
			.from(coins)
			.where(eq(coins.id, term))
			.limit(1);

		if (byId.length > 0) {
			return byId[0];
		}

		// Finally, try partial name match
		const allCoins = await db.select().from(coins);
		const found = allCoins.find(
			(c) =>
				c.name.toLowerCase().includes(term) ||
				c.id.toLowerCase().includes(term),
		);

		return found || null;
	} catch (error) {
		console.error(`Error searching for coin "${searchTerm}":`, error);
		throw new Error(`Failed to search for coin "${searchTerm}"`);
	}
}

/**
 * Format a price value for display
 * @param price - Price as string or number
 * @returns Formatted price string
 */
export function formatPrice(price: string | number | null | undefined): string {
	if (!price) return "N/A";
	const num = typeof price === "string" ? parseFloat(price) : price;
	if (Number.isNaN(num)) return "N/A";
	return `$${num.toLocaleString("en-US", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	})}`;
}

/**
 * Normalize coin name to match database ID format
 * @param name - Raw coin name
 * @returns Normalized name (lowercase, trimmed)
 */
export function normalizeCoinName(name: string): string {
	return name.toLowerCase().trim();
}

/**
 * Parse a user query to extract intent, coin name, and days
 */
export interface ParsedQuery {
	intent: "PRICE_QUERY" | "TREND_QUERY" | "GENERAL_QUERY";
	coinName: string | null;
	days: number;
}

export function parseQuery(query: string): ParsedQuery {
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

			return {
				intent: "TREND_QUERY",
				coinName,
				days: Math.max(1, Math.min(days, 365)), // Clamp between 1-365
			};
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
			return {
				intent: "PRICE_QUERY",
				coinName: match[1],
				days: 1,
			};
		}
	}

	return { intent: "GENERAL_QUERY", coinName: null, days: 0 };
}
