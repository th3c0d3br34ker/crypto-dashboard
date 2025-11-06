"use server";

import type { Coin, HistoricalPrice } from "@/db/schema";

/**
 * Fetch all coins (top 10 by default)
 * This is a server action that calls our own API route
 */
export async function fetchCoins(limit: number = 10): Promise<Coin[]> {
	try {
		const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
		const response = await fetch(`${baseUrl}/api/coins?limit=${limit}`, {
			next: { revalidate: 60 }, // Cache for 60 seconds
		});

		if (!response.ok) {
			console.error(`Failed to fetch coins: ${response.status}`);
			return [];
		}

		return response.json();
	} catch (error) {
		console.error("Error fetching coins:", error);
		return [];
	}
}

/**
 * Fetch historical price data for a specific coin
 * This is a server action that calls our own API route
 */
export async function fetchCoinHistory(
	coinId: string,
	limit: number = 30,
): Promise<HistoricalPrice[]> {
	try {
		const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
		const response = await fetch(
			`${baseUrl}/api/coins/${coinId}/history?limit=${limit}`,
			{
				next: { revalidate: 60 },
			},
		);

		if (!response.ok) {
			console.error(
				`Failed to fetch history for ${coinId}: ${response.status}`,
			);
			return [];
		}

		return response.json();
	} catch (error) {
		console.error(`Error fetching history for ${coinId}:`, error);
		return [];
	}
}
