import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { queryCoinHistory } from "@/lib/queries";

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
 * - 500: Server error
 *
 * Example:
 * GET /api/coins/bitcoin/history
 * GET /api/coins/ethereum/history?limit=60
 */
export async function GET(
	request: NextRequest,
	{ params }: { params: { id: string } },
) {
	try {
		const { id } = params;

		if (!id || typeof id !== "string") {
			return NextResponse.json(
				{ error: "Coin ID is required" },
				{ status: 400 },
			);
		}

		// Validate coin ID format (alphanumeric, hyphens allowed)
		if (!/^[a-z0-9\-]+$/.test(id)) {
			return NextResponse.json(
				{ error: "Invalid coin ID format" },
				{ status: 400 },
			);
		}

		// Get limit from query parameters
		const searchParams = request.nextUrl.searchParams;
		const limitParam = searchParams.get("limit");
		let queryLimit = 30; // Default limit

		if (limitParam) {
			const parsedLimit = parseInt(limitParam, 10);

			// Validate limit
			if (Number.isNaN(parsedLimit) || parsedLimit < 1) {
				return NextResponse.json(
					{ error: "Limit must be a positive integer" },
					{ status: 400 },
				);
			}

			if (parsedLimit > 365) {
				return NextResponse.json(
					{ error: "Limit cannot exceed 365 days" },
					{ status: 400 },
				);
			}

			queryLimit = parsedLimit;
		}

		// Query historical prices using shared function
		const history = await queryCoinHistory(id, queryLimit);

		// If no data found, return empty array with 200 status
		// (coin might exist but have no history yet)
		return NextResponse.json(history);
	} catch (error) {
		console.error("Error fetching historical prices:", error);
		return NextResponse.json(
			{ error: "Failed to fetch historical prices" },
			{ status: 500 },
		);
	}
}
