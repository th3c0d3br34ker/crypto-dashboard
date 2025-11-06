import {
	integer,
	numeric,
	pgTable,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";

export const coins = pgTable("coins", {
	id: text("id").primaryKey(), // e.g., "bitcoin"
	name: text("name").notNull(),
	symbol: text("symbol").notNull(),
	image: text("image"),
	currentPrice: numeric("current_price"),
	marketCap: numeric("market_cap"),
	marketCapRank: integer("market_cap_rank"),
	volume24h: numeric("volume_24h"),
	priceChangePercentage24h: numeric("price_change_percentage_24h"),
	high24h: numeric("high_24h"),
	low24h: numeric("low_24h"),
	priceChange24h: numeric("price_change_24h"),
	lastUpdated: timestamp("last_updated", { withTimezone: true }),
});

export const historicalPrices = pgTable("historical_prices", {
	id: serial("id").primaryKey(),
	coinId: text("coin_id")
		.notNull()
		.references(() => coins.id, { onDelete: "cascade" }),
	timestamp: timestamp("timestamp", { withTimezone: true }).notNull(),
	price: numeric("price").notNull(),
	marketCap: numeric("market_cap"),
	totalVolume: numeric("total_volume"),
});

/**
 * Type exports for use in API routes and components
 */
export type Coin = typeof coins.$inferSelect;
export type NewCoin = typeof coins.$inferInsert;
export type HistoricalPrice = typeof historicalPrices.$inferSelect;
export type NewHistoricalPrice = typeof historicalPrices.$inferInsert;
