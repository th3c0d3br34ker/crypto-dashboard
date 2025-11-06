"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { Coin } from "@/db/schema";

interface CoinsTableProps {
	coins: Coin[];
	onSelectCoin: (coin: Coin) => void;
}

type SortField = "price" | "change" | "volume" | "rank" | null;
type SortOrder = "asc" | "desc";

interface SortIconProps {
	field: SortField;
	sortField: SortField;
	sortOrder: SortOrder;
}

function SortIcon({ field, sortField, sortOrder }: SortIconProps) {
	if (sortField !== field) return null;
	return sortOrder === "asc" ? (
		<ChevronUp className="w-4 h-4 inline ml-1" />
	) : (
		<ChevronDown className="w-4 h-4 inline ml-1" />
	);
}

export function CoinsTable({ coins, onSelectCoin }: CoinsTableProps) {
	const [sortField, setSortField] = useState<SortField>(null);
	const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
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

	const handleSort = (field: SortField) => {
		if (sortField === field) {
			// Toggle sort order if clicking the same column
			setSortOrder(sortOrder === "asc" ? "desc" : "asc");
		} else {
			// Set new sort field and default to ascending
			setSortField(field);
			setSortOrder("asc");
		}
	};

	const sortedCoins = [...coins].sort((a, b) => {
		if (!sortField) return 0;

		let aVal: number;
		let bVal: number;

		switch (sortField) {
			case "price":
				aVal = parseFloat(a.currentPrice || "0");
				bVal = parseFloat(b.currentPrice || "0");
				break;
			case "change":
				aVal = parseFloat(a.priceChangePercentage24h || "0");
				bVal = parseFloat(b.priceChangePercentage24h || "0");
				break;
			case "volume":
				aVal = parseFloat(a.volume24h || "0");
				bVal = parseFloat(b.volume24h || "0");
				break;
			case "rank":
				aVal = a.marketCapRank ?? Number.MAX_VALUE;
				bVal = b.marketCapRank ?? Number.MAX_VALUE;
				break;
			default:
				return 0;
		}

		return sortOrder === "asc" ? aVal - bVal : bVal - aVal;
	});

	return (
		<div className="rounded-lg border">
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead className="w-[200px]">Name</TableHead>
						<TableHead
							className="text-right cursor-pointer hover:bg-muted/50 transition-colors"
							onClick={() => handleSort("price")}
						>
							<div className="flex items-center justify-end gap-1">
								Price
								<SortIcon
									field="price"
									sortField={sortField}
									sortOrder={sortOrder}
								/>
							</div>
						</TableHead>
						<TableHead
							className="text-right cursor-pointer hover:bg-muted/50 transition-colors"
							onClick={() => handleSort("change")}
						>
							<div className="flex items-center justify-end gap-1">
								24h Change
								<SortIcon
									field="change"
									sortField={sortField}
									sortOrder={sortOrder}
								/>
							</div>
						</TableHead>
						<TableHead
							className="text-right cursor-pointer hover:bg-muted/50 transition-colors"
							onClick={() => handleSort("volume")}
						>
							<div className="flex items-center justify-end gap-1">
								24h Volume
								<SortIcon
									field="volume"
									sortField={sortField}
									sortOrder={sortOrder}
								/>
							</div>
						</TableHead>
						<TableHead
							className="text-right cursor-pointer hover:bg-muted/50 transition-colors"
							onClick={() => handleSort("rank")}
						>
							<div className="flex items-center justify-end gap-1">
								Rank
								<SortIcon
									field="rank"
									sortField={sortField}
									sortOrder={sortOrder}
								/>
							</div>
						</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{sortedCoins.map((coin) => {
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
