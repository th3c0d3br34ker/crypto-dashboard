import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
	throw new Error(
		"NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are not set",
	);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const COINGECKO_API_URL = "https://api.coingecko.com/api/v3";
const COINGECKO_API_KEY = process.env.COINGECKO_API_KEY;
const CURRENCY = "inr";
const TOP_COINS_LIMIT = 10;
const HISTORICAL_DAYS = 30;

interface CoinMarketData {
	id: string;
	name: string;
	symbol: string;
	image: string;
	current_price: number;
	market_cap: number;
	market_cap_rank: number;
	total_volume: number;
	price_change_percentage_24h: number;
	high_24h: number;
	low_24h: number;
	price_change_24h: number;
	last_updated: string;
}

interface HistoricalPriceData {
	prices: [number, number][];
	market_caps: [number, number][];
	total_volumes: [number, number][];
}

async function fetchTopCoins(): Promise<CoinMarketData[]> {
	console.log(`📥 Fetching top ${TOP_COINS_LIMIT} coins from CoinGecko...`);
	const url = `${COINGECKO_API_URL}/coins/markets?vs_currency=${CURRENCY}&per_page=${TOP_COINS_LIMIT}&precision=2&order=market_cap_desc`;

	const headers: Record<string, string> = {};
	if (COINGECKO_API_KEY) {
		headers["x-cg-demo-api-key"] = COINGECKO_API_KEY;
	}

	const response = await fetch(url, { headers });
	if (!response.ok) {
		throw new Error(`Failed to fetch coins: ${response.statusText}`);
	}

	const data = await response.json();
	console.log(`✅ Fetched ${data.length} coins`);
	return data;
}

async function fetchHistoricalData(
	coinId: string,
): Promise<HistoricalPriceData> {
	console.log(`📈 Fetching ${HISTORICAL_DAYS}-day history for ${coinId}...`);
	const url = `${COINGECKO_API_URL}/coins/${coinId}/market_chart?vs_currency=${CURRENCY}&days=${HISTORICAL_DAYS}&precision=1`;

	const headers: Record<string, string> = {};
	if (COINGECKO_API_KEY) {
		headers["x-cg-demo-api-key"] = COINGECKO_API_KEY;
	}

	let retries = 3;
	let lastError: Error | null = null;

	while (retries > 0) {
		try {
			const response = await fetch(url, { headers });
			if (!response.ok) {
				if (response.status === 429) {
					// Rate limited, wait and retry
					const waitTime = 2000 * (4 - retries);
					console.log(
						`⏳ Rate limited. Waiting ${waitTime}ms before retry...`,
					);
					await new Promise((resolve) => setTimeout(resolve, waitTime));
					retries--;
					continue;
				}
				throw new Error(
					`Failed to fetch history for ${coinId}: ${response.statusText}`,
				);
			}

			const data = await response.json();
			console.log(
				`✅ Fetched ${data.prices.length} price points for ${coinId}`,
			);
			return data;
		} catch (error) {
			lastError = error instanceof Error ? error : new Error(String(error));
			retries--;
			if (retries > 0) {
				await new Promise((resolve) => setTimeout(resolve, 2000));
			}
		}
	}

	throw lastError || new Error(`Failed to fetch history for ${coinId}`);
}

async function seedDatabase() {
	try {
		console.log("🌱 Starting database seeding...\n");

		// Fetch top coins
		const topCoins = await fetchTopCoins();
		console.log();

		// Insert coins
		console.log("💾 Inserting coins into database...");
		for (const coin of topCoins) {
			const { error } = await supabase.from("coins").upsert({
				id: coin.id,
				name: coin.name,
				symbol: coin.symbol.toUpperCase(),
				image: coin.image,
				current_price: coin.current_price.toString(),
				market_cap: coin.market_cap?.toString(),
				market_cap_rank: coin.market_cap_rank,
				volume_24h: coin.total_volume?.toString(),
				price_change_percentage_24h:
					coin.price_change_percentage_24h?.toString(),
				high_24h: coin.high_24h?.toString(),
				low_24h: coin.low_24h?.toString(),
				price_change_24h: coin.price_change_24h?.toString(),
				last_updated: new Date(coin.last_updated).toISOString(),
			});

			if (error) {
				console.error(`❌ Error upserting coin ${coin.id}:`, error);
				throw error;
			}
		}
		console.log(`✅ Inserted ${topCoins.length} coins\n`);

		// Fetch and insert historical data
		console.log("📊 Fetching and inserting historical price data...");
		for (const coin of topCoins) {
			const historicalData = await fetchHistoricalData(coin.id);

			// Prepare batch insert data
			const historicalRecords = historicalData.prices.map((entry, index) => {
				const [timestamp, price] = entry;
				const marketCapEntry = historicalData.market_caps[index];
				const volumeEntry = historicalData.total_volumes[index];

				return {
					coin_id: coin.id,
					timestamp: new Date(timestamp).toISOString(),
					price: price.toString(),
					market_cap: marketCapEntry ? marketCapEntry[1].toString() : null,
					total_volume: volumeEntry ? volumeEntry[1].toString() : null,
				};
			});

			// Insert in batches to avoid request size limits
			const BATCH_SIZE = 100;
			for (let i = 0; i < historicalRecords.length; i += BATCH_SIZE) {
				const batch = historicalRecords.slice(i, i + BATCH_SIZE);
				const { error } = await supabase
					.from("historical_prices")
					.insert(batch);

				if (error) {
					console.error(`❌ Error inserting historical data:`, error);
					throw error;
				}
			}

			console.log(
				`✅ Inserted ${historicalData.prices.length} price points for ${coin.name}`,
			);
		}

		console.log("\n✨ Database seeding completed successfully!");
		process.exit(0);
	} catch (error) {
		console.error("❌ Error during seeding:", error);
		process.exit(1);
	}
}

seedDatabase();
