import { coins } from "@/db/schema";
import { db } from "@/lib/db";
import { desc } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * GET /api/coins
 *
 * Retrieves the top N coins sorted by market cap rank
 *
 * Query Parameters:
 * - limit: number (default: 10, max: 100) - Number of coins to return
 *
 * Response:
 * - 200: Array of coins with market data
 * - 400: Invalid query parameters
 * - 500: Server error
 *
 * Example:
 * GET /api/coins?limit=5
 */
export async function GET(request: NextRequest) {
	try {
		// Get limit from query parameters
		const searchParams = request.nextUrl.searchParams;
		const limitParam = searchParams.get("limit");
		let queryLimit = 10; // Default limit

		if (limitParam) {
			const parsedLimit = parseInt(limitParam, 10);

			// Validate limit
			if (Number.isNaN(parsedLimit) || parsedLimit < 1) {
				return NextResponse.json(
					{ error: "Limit must be a positive integer" },
					{ status: 400 },
				);
			}

			if (parsedLimit > 100) {
				return NextResponse.json(
					{ error: "Limit cannot exceed 100" },
					{ status: 400 },
				);
			}

			queryLimit = parsedLimit;
		}

		// Query coins from database, sorted by market cap rank
		const topCoins = await db
			.select()
			.from(coins)
			.orderBy(coins.marketCapRank ? desc(coins.marketCapRank) : desc(coins.id))
			.limit(queryLimit);

		// Return coins data
		return NextResponse.json(topCoins);
	} catch (error) {
		console.error("Error fetching coins:", error);
		return NextResponse.json(
			{ error: "Failed to fetch coins" },
			{ status: 500 },
		);
	}
}
