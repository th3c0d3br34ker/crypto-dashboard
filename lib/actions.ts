"use server";

import type { Coin, HistoricalPrice } from "@/db/schema";
import {
	parseQuery,
	queryCoinByNameOrSymbol,
	queryCoinHistory,
	queryCoins,
} from "@/lib/queries";
import { formatPrice } from "./utils";

/**
 * Fetch all coins (top 10 by default)
 * Directly queries the database instead of calling an API route
 */
export async function fetchCoins(limit: number = 10): Promise<Coin[]> {
	try {
		return await queryCoins(limit);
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
		return await queryCoinHistory(coinId, limit);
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

export async function askChat(query: string): Promise<ChatResponse> {
	try {
		const { intent, coinName, days } = parseQuery(query);

		if (intent === "PRICE_QUERY" && coinName) {
			const coin = await queryCoinByNameOrSymbol(coinName);

			if (coin) {
				const price = formatPrice(coin.currentPrice);
				return {
					response: `The price of ${coin.name} is ${price}.`,
					intent: "PRICE_QUERY",
					coinId: coin.id,
				};
			}

			return {
				response: `I couldn't find information about ${coinName}.`,
				intent: "PRICE_QUERY",
			};
		}

		if (intent === "TREND_QUERY" && coinName) {
			const coin = await queryCoinByNameOrSymbol(coinName);

			if (coin) {
				return {
					response: `Here's the ${days}-day trend for ${coin.name}.`,
					intent: "TREND_QUERY",
					coinId: coin.id,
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
