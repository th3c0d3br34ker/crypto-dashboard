import { createClient } from "@supabase/supabase-js";

async function testDatabaseConnection() {
	const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
	const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

	if (!supabaseUrl || !supabaseKey) {
		console.error(
			"❌ ERROR: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables are not set",
		);
		process.exit(1);
	}

	console.log("🔍 Testing Supabase connection...");
	console.log(`📍 Supabase URL: ${supabaseUrl}`);

	const supabase = createClient(supabaseUrl, supabaseKey);

	try {
		// Test connection by querying the coins table
		const { data, error } = await supabase.from("coins").select("*").limit(1);

		if (error) {
			throw error;
		}

		console.log("✅ Successfully connected to Supabase!");
		console.log(`📊 Coins table has data: ${data && data.length > 0}`);

		if (data && data.length > 0) {
			console.log(
				`� Sample coin: ${data[0].name} (${data[0].symbol.toUpperCase()})`,
			);
		}

		console.log("✅ Connection test passed!");
		process.exit(0);
	} catch (error) {
		console.error("❌ ERROR: Failed to connect to Supabase");
		console.error(error instanceof Error ? error.message : String(error));
		process.exit(1);
	}
}

testDatabaseConnection();
