"use client";

import type { Coin } from "@/db/schema";
import { Badge } from "@/components/ui/badge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";

interface CoinsTableProps {
	coins: Coin[];
	onSelectCoin: (coin: Coin) => void;
}

export function CoinsTable({ coins, onSelectCoin }: CoinsTableProps) {
	const formatPrice = (price: string | null) => {
		if (!price) return "N/A";
		return `₹${parseFloat(price).toLocaleString("en-IN", {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2,
		})}`;
	};

	const formatVolume = (volume: string | null) => {
		if (!volume) return "N/A";
		const num = parseFloat(volume);
		if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
		if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
		return `₹${num.toLocaleString("en-IN", {
			maximumFractionDigits: 0,
		})}`;
	};

	const formatPercentage = (
		percentage: string | null,
	): { value: string; color: string } => {
		if (!percentage) return { value: "N/A", color: "gray" };
		const num = parseFloat(percentage);
		const value = `${num > 0 ? "+" : ""}${num.toFixed(2)}%`;
		const color = num > 0 ? "green" : num < 0 ? "red" : "gray";
		return { value, color };
	};

	return (
		<div className="rounded-lg border">
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead className="w-[200px]">Name</TableHead>
						<TableHead className="text-right">Price</TableHead>
						<TableHead className="text-right">24h Change</TableHead>
						<TableHead className="text-right">24h Volume</TableHead>
						<TableHead className="text-right">Rank</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{coins.map((coin) => {
						const change = formatPercentage(coin.priceChangePercentage24h);
						return (
							<TableRow
								key={coin.id}
								className="cursor-pointer hover:bg-muted/50 transition-colors"
								onClick={() => onSelectCoin(coin)}
							>
								<TableCell className="font-medium">
									<div className="flex flex-col gap-1">
										<span>{coin.name}</span>
										<span className="text-xs text-muted-foreground uppercase">
											{coin.symbol}
										</span>
									</div>
								</TableCell>
								<TableCell className="text-right font-medium">
									{formatPrice(coin.currentPrice)}
								</TableCell>
								<TableCell className="text-right">
									<Badge
										variant="outline"
										className={`${
											change.color === "green"
												? "text-green-600 border-green-200"
												: change.color === "red"
													? "text-red-600 border-red-200"
													: ""
										}`}
									>
										{change.value}
									</Badge>
								</TableCell>
								<TableCell className="text-right text-sm">
									{formatVolume(coin.volume24h)}
								</TableCell>
								<TableCell className="text-right text-sm">
									{coin.marketCapRank || "N/A"}
								</TableCell>
							</TableRow>
						);
					})}
				</TableBody>
			</Table>
		</div>
	);
}
