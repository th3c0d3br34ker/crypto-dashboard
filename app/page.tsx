import { Dashboard } from "@/components/Dashboard";
import { fetchCoins } from "@/lib/actions";

export default async function Home() {
	// Server-side data fetching
	const coins = await fetchCoins(10);

	return (
		<main className="min-h-screen bg-background">
			<div className="container mx-auto px-4 py-8">
				<Dashboard initialCoins={coins} />
			</div>
		</main>
	);
}
