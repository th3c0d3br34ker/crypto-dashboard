"use client";

import { useState, useCallback, useEffect } from "react";
import type { Coin, HistoricalPrice } from "@/db/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CoinsTable } from "./CoinsTable";
import { CoinChart } from "./CoinChart";
import { ChatPanel } from "./ChatPanel";
import { fetchCoinHistory } from "@/lib/actions";

interface DashboardProps {
	initialCoins: Coin[];
}

export function Dashboard({ initialCoins }: DashboardProps) {
	const [selectedCoin, setSelectedCoin] = useState<Coin | null>(
		initialCoins[0] || null,
	);
	const [chartData, setChartData] = useState<HistoricalPrice[]>([]);
	const [isLoadingChart, setIsLoadingChart] = useState(false);
	const [hasLoadedInitial, setHasLoadedInitial] = useState(false);

	const handleSelectCoin = useCallback(async (coin: Coin) => {
		setSelectedCoin(coin);
		setIsLoadingChart(true);

		try {
			const data = await fetchCoinHistory(coin.id, 30);
			setChartData(data);
		} catch (error) {
			console.error("Error loading chart data:", error);
			setChartData([]);
		} finally {
			setIsLoadingChart(false);
		}
	}, []);

	// Load initial chart data on mount
	useEffect(() => {
		if (!hasLoadedInitial && selectedCoin) {
			setHasLoadedInitial(true);
			handleSelectCoin(selectedCoin);
		}
	}, [hasLoadedInitial, selectedCoin, handleSelectCoin]);

	return (
		<div className="space-y-6">
			{/* Header */}
			<div>
				<h1 className="text-3xl font-bold tracking-tight">Crypto Dashboard</h1>
				<p className="text-muted-foreground mt-2">
					Track top cryptocurrencies and their price trends
				</p>
			</div>

			{/* Main Content Grid */}
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
				{/* Left Column: Chart and Table */}
				<div className="lg:col-span-2 space-y-6">
					{/* Table Card */}
					<Card>
						<CardHeader>
							<CardTitle>Top 10 Cryptocurrencies</CardTitle>
						</CardHeader>
						<CardContent>
							<CoinsTable
								coins={initialCoins}
								onSelectCoin={handleSelectCoin}
							/>
						</CardContent>
					</Card>

					{/* Chart Card */}
					<Card>
						<CardHeader>
							<CardTitle>Price Trend</CardTitle>
						</CardHeader>
						<CardContent>
							<CoinChart
								data={chartData}
								coinName={selectedCoin?.name || "N/A"}
								isLoading={isLoadingChart}
								coins={initialCoins}
								selectedCoinId={selectedCoin?.id}
								onCoinChange={(coinId) => {
									const coin = initialCoins.find((c) => c.id === coinId);
									if (coin) {
										handleSelectCoin(coin);
									}
								}}
							/>
						</CardContent>
					</Card>
				</div>

				{/* Right Column: Chat Panel */}
				<div className="lg:col-span-1">
					<ChatPanel />
				</div>
			</div>
		</div>
	);
}
