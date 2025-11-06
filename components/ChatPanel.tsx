"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function ChatPanel() {
	return (
		<Card className="flex flex-col h-full">
			<CardHeader>
				<CardTitle>Chat Assistant</CardTitle>
			</CardHeader>
			<CardContent className="flex-1 flex flex-col gap-4">
				{/* Messages Area */}
				<div className="flex-1 bg-muted/30 rounded-lg p-4 overflow-y-auto">
					<div className="flex flex-col gap-3">
						<div className="max-w-xs bg-background rounded-lg p-3 border">
							<p className="text-sm text-muted-foreground">
								💬 Ask me anything about the cryptocurrencies shown in the
								table! Try asking about prices, trends, or market data.
							</p>
						</div>
					</div>
				</div>

				{/* Input Area */}
				<div className="flex gap-2">
					<Input
						placeholder="Ask about crypto..."
						disabled
						className="text-sm"
					/>
					<Button size="sm" disabled>
						Send
					</Button>
				</div>

				<p className="text-xs text-muted-foreground">
					Chat assistant coming soon!
				</p>
			</CardContent>
		</Card>
	);
}
