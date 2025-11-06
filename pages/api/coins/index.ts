import { coins } from "@/db/schema";
import { db } from "@/lib/db";
import { desc } from "drizzle-orm";
import type { NextApiRequest, NextApiResponse } from "next";

interface ErrorResponse {
	error: string;
}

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
export default async function handler(
	req: NextApiRequest,
	res: NextApiResponse<(typeof coins.$inferSelect)[] | ErrorResponse>,
) {
	// Only allow GET requests
	if (req.method !== "GET") {
		return res.status(405).json({ error: "Method not allowed" });
	}

	try {
		// Get limit from query parameters
		const limitParam = req.query.limit;
		let queryLimit = 10; // Default limit

		if (limitParam) {
			const parsedLimit = parseInt(limitParam as string, 10);

			// Validate limit
			if (Number.isNaN(parsedLimit) || parsedLimit < 1) {
				return res
					.status(400)
					.json({ error: "Limit must be a positive integer" });
			}

			if (parsedLimit > 100) {
				return res.status(400).json({ error: "Limit cannot exceed 100" });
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
		res.status(200).json(topCoins);
	} catch (error) {
		console.error("Error fetching coins:", error);
		res.status(500).json({ error: "Failed to fetch coins" });
	}
}
