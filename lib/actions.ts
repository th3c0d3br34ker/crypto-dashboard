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

/**
 * Send a query to the chat/Q&A endpoint
 * This is a server action that calls our chat API route
 */
export interface ChatResponse {
	response: string;
	intent: "PRICE_QUERY" | "TREND_QUERY" | "GENERAL_QUERY";
	coinId?: string;
	daysRequested?: number;
}

export async function askChat(query: string): Promise<ChatResponse> {
	try {
		const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
		const response = await fetch(`${baseUrl}/api/chat`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ query }),
		});

		if (!response.ok) {
			console.error(`Failed to send chat message: ${response.status}`);
			return {
				response: "Sorry, I couldn't process your message. Please try again.",
				intent: "GENERAL_QUERY",
			};
		}

		return response.json();
	} catch (error) {
		console.error("Error sending chat message:", error);
		return {
			response: "Sorry, there was an error. Please try again.",
			intent: "GENERAL_QUERY",
		};
	}
}
