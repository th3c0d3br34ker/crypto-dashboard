"use client";

import type { Coin, HistoricalPrice } from "@/db/schema";
import {
	LineChart,
	Line,
	XAxis,
	YAxis,
	CartesianGrid,
	Tooltip,
	ResponsiveContainer,
} from "recharts";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

interface CoinChartProps {
	data: HistoricalPrice[];
	coinName: string;
	isLoading?: boolean;
	coins?: Coin[];
	selectedCoinId?: string;
	onCoinChange?: (coinId: string) => void;
}

export function CoinChart({
	data,
	coinName,
	isLoading = false,
	coins = [],
	selectedCoinId = "",
	onCoinChange,
}: CoinChartProps) {
	if (isLoading) {
		return (
			<div className="w-full space-y-4">
				<div className="flex items-center justify-between gap-4">
					<Skeleton className="h-8 w-64" />
					<Skeleton className="h-9 w-[200px]" />
				</div>
				<div className="bg-background rounded-lg border p-4">
					<Skeleton className="w-full h-[400px]" />
				</div>
			</div>
		);
	}

	if (!data || data.length === 0) {
		return (
			<div className="space-y-4">
				{coins && coins.length > 0 && onCoinChange && (
					<div className="flex items-center gap-2">
						<Select value={selectedCoinId} onValueChange={onCoinChange}>
							<SelectTrigger className="w-[200px]">
								<SelectValue placeholder="Select a coin..." />
							</SelectTrigger>
							<SelectContent>
								{coins.map((coin) => (
									<SelectItem key={coin.id} value={coin.id}>
										{coin.name} ({coin.symbol})
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				)}
				<div className="w-full h-[400px] flex items-center justify-center bg-muted/30 rounded-lg border">
					<p className="text-muted-foreground">
						No data available. Select a coin to view its history.
					</p>
				</div>
			</div>
		);
	}

	// Transform data for recharts
	const chartData = data
		.map((point) => ({
			timestamp: point.timestamp
				? new Date(point.timestamp).toLocaleDateString("en-US", {
						month: "short",
						day: "numeric",
					})
				: "N/A",
			price: parseFloat(point.price),
		}))
		.reverse(); // Show oldest to newest

	return (
		<div className="w-full space-y-4">
			<div className="flex items-center justify-between gap-4">
				<h3 className="text-lg font-semibold">
					{coinName} - 30 Day Price History
				</h3>
				{coins && coins.length > 0 && onCoinChange && (
					<Select value={selectedCoinId} onValueChange={onCoinChange}>
						<SelectTrigger className="w-[200px]">
							<SelectValue placeholder="Select a coin..." />
						</SelectTrigger>
						<SelectContent>
							{coins.map((coin) => (
								<SelectItem key={coin.id} value={coin.id}>
									{coin.name} ({coin.symbol})
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				)}
			</div>
			<div className="bg-background rounded-lg border p-4">
				<ResponsiveContainer width="100%" height={400}>
					<LineChart data={chartData}>
						<CartesianGrid strokeDasharray="3 3" />
						<XAxis
							dataKey="timestamp"
							stroke="hsl(var(--muted-foreground))"
							style={{
								fontSize: "0.875rem",
							}}
						/>
						<YAxis
							stroke="hsl(var(--muted-foreground))"
							style={{
								fontSize: "0.875rem",
							}}
							tickFormatter={(value) =>
								`₹${value.toLocaleString("en-IN", {
									minimumFractionDigits: 0,
									maximumFractionDigits: 0,
								})}`
							}
						/>
						<Tooltip
							contentStyle={{
								backgroundColor: "hsl(var(--background))",
								border: "1px solid hsl(var(--border))",
								borderRadius: "0.5rem",
							}}
							formatter={(value: number) =>
								`₹${value.toLocaleString("en-IN", {
									minimumFractionDigits: 2,
									maximumFractionDigits: 2,
								})}`
							}
						/>
						<Line
							type="monotone"
							dataKey="price"
							stroke="hsl(var(--primary))"
							strokeWidth={2}
							dot={false}
							isAnimationActive={false}
						/>
					</LineChart>
				</ResponsiveContainer>
			</div>
		</div>
	);
}
