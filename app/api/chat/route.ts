import { desc, eq } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { historicalPrices } from "@/db/schema";
import { db } from "@/lib/db";
import {
	parseQuery,
	queryCoinById,
	queryCoinByNameOrSymbol,
} from "@/lib/queries";
import { formatPrice } from "@/lib/utils";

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
 * Handle price query
 */
async function handlePriceQuery(coinId: string): Promise<string> {
	const coin = await queryCoinById(coinId);

	if (!coin) {
		return `I couldn't find ${coinId} in the database.`;
	}

	const price = formatPrice(coin.currentPrice);
	const change = parseFloat(coin.priceChangePercentage24h || "0");
	const changeStr = `${change > 0 ? "📈" : change < 0 ? "📉" : "➡️"} ${Math.abs(change).toFixed(2)}%`;

	return `The current price of ${coin.name} (${coin.symbol.toUpperCase()}) is ${price}, with a 24h change of ${changeStr}.`;
}

/**
 * Handle trend query
 */
async function handleTrendQuery(coinId: string, days: number): Promise<string> {
	const coin = await queryCoinById(coinId);

	if (!coin) {
		return `I couldn't find ${coinId} in the database.`;
	}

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
		return `No historical data available for ${coin.name} for the past ${days} days.`;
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
		`${coin.name} (${coin.symbol.toUpperCase()}) over the past ${days} days:\n` +
		`• Min: ${formatPrice(minPrice)}\n` +
		`• Max: ${formatPrice(maxPrice)}\n` +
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

		// Parse the query using shared function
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

		// Find the coin using shared function
		const foundCoin = await queryCoinByNameOrSymbol(coinName);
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
