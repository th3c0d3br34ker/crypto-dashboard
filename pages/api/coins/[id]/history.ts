import type { NextApiRequest, NextApiResponse } from "next";
import { db } from "@/lib/db";
import { historicalPrices } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

interface HistoricalPrice {
	id: number;
	coinId: string;
	timestamp: Date | null;
	price: string;
	marketCap: string | null;
	totalVolume: string | null;
}

interface ErrorResponse {
	error: string;
}

/**
 * GET /api/coins/[id]/history
 *
 * Retrieves historical price data for a specific coin
 *
 * Path Parameters:
 * - id: string - The coin ID (e.g., "bitcoin", "ethereum")
 *
 * Query Parameters:
 * - limit: number (default: 30, max: 365) - Number of historical records to return
 * - days: number - Alternative parameter to specify days of history (default: 30)
 *
 * Response:
 * - 200: Array of historical price points
 * - 400: Invalid parameters or coin not found
 * - 405: Method not allowed
 * - 500: Server error
 *
 * Example:
 * GET /api/coins/bitcoin/history
 * GET /api/coins/ethereum/history?limit=60
 */
export default async function handler(
	req: NextApiRequest,
	res: NextApiResponse<HistoricalPrice[] | ErrorResponse>,
) {
	// Only allow GET requests
	if (req.method !== "GET") {
		return res.status(405).json({ error: "Method not allowed" });
	}

	try {
		// Get coin ID from dynamic route parameter
		const { id } = req.query;

		if (!id || typeof id !== "string") {
			return res.status(400).json({ error: "Coin ID is required" });
		}

		// Validate coin ID format (alphanumeric, hyphens allowed)
		if (!/^[a-z0-9\-]+$/.test(id)) {
			return res.status(400).json({ error: "Invalid coin ID format" });
		}

		// Get limit from query parameters
		const limitParam = req.query.limit;
		let queryLimit = 30; // Default limit

		if (limitParam) {
			const parsedLimit = parseInt(limitParam as string, 10);

			// Validate limit
			if (Number.isNaN(parsedLimit) || parsedLimit < 1) {
				return res
					.status(400)
					.json({ error: "Limit must be a positive integer" });
			}

			if (parsedLimit > 365) {
				return res.status(400).json({ error: "Limit cannot exceed 365 days" });
			}

			queryLimit = parsedLimit;
		}

		// Query historical prices from database, sorted by most recent first
		const history = await db
			.select()
			.from(historicalPrices)
			.where(eq(historicalPrices.coinId, id))
			.orderBy(desc(historicalPrices.timestamp))
			.limit(queryLimit);

		// If no data found, return empty array with 200 status
		// (coin might exist but have no history yet)
		res.status(200).json(history.reverse()); // Reverse to get oldest first
	} catch (error) {
		console.error("Error fetching historical prices:", error);
		res.status(500).json({ error: "Failed to fetch historical prices" });
	}
}
