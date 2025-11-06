import 'dotenv/config';
import { db } from '@/lib/db';

/**
 * Test script to verify the getDb() function and database connection
 * 
 * Run with: bun scripts/testGetDb.ts
 */
async function main() {
	try {
		console.log('🔍 Testing database connection...\n');

		// Test 1: Check if db instance exists
		console.log('✅ Test 1: Database instance created');
		console.log(`   db object: ${db ? 'OK' : 'FAILED'}\n`);

		// Test 2: Query the coins table
		console.log('✅ Test 2: Querying coins table...');
		const coins = await db.query.coins.findMany({
			limit: 5,
		});
		console.log(`   Found ${coins.length} coins`);
		if (coins.length > 0) {
			console.log(`   Sample coin: ${coins[0].name} (${coins[0].symbol})\n`);
		} else {
			console.log('   No coins found in database (table may be empty)\n');
		}

		// Test 3: Query the historical prices table
		console.log('✅ Test 3: Querying historical_prices table...');
		const historicalPrices = await db.query.historicalPrices.findMany({
			limit: 5,
		});
		console.log(`   Found ${historicalPrices.length} historical price records`);
		if (historicalPrices.length > 0) {
			console.log(`   Sample record: ${JSON.stringify(historicalPrices[0], null, 2)}\n`);
		} else {
			console.log('   No historical prices found in database (table may be empty)\n');
		}

		// Test 4: Get coin details with price info
		console.log('✅ Test 4: Getting coin with price details...');
		const coinWithPrice = await db.query.coins.findFirst();
		if (coinWithPrice) {
			console.log(`   ${coinWithPrice.name}`);
			console.log(`   Price: ${coinWithPrice.currentPrice}`);
			console.log(`   Market Cap Rank: ${coinWithPrice.marketCapRank}\n`);
		} else {
			console.log('   No coins with prices found\n');
		}

		console.log('🎉 All tests passed! Database connection is working correctly.');
	} catch (error) {
		console.error('❌ Test failed with error:');
		if (error instanceof Error) {
			console.error(`   ${error.message}`);
			console.error(`   Stack: ${error.stack}`);
		} else {
			console.error(`   ${JSON.stringify(error)}`);
		}
		process.exit(1);
	}
}

main();
