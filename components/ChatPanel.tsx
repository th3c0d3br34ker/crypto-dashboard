"use client";

import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { askChat } from "@/lib/actions";
import { Send } from "lucide-react";

interface ChatMessage {
	id: string;
	text: string;
	sender: "user" | "assistant";
	timestamp: Date;
}

export function ChatPanel() {
	const [messages, setMessages] = useState<ChatMessage[]>([
		{
			id: "welcome",
			text: "💬 Ask me anything about the cryptocurrencies! Try asking about prices, trends, or market data.",
			sender: "assistant",
			timestamp: new Date(),
		},
	]);
	const [input, setInput] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const messagesEndRef = useRef<HTMLDivElement>(null);

	// Auto-scroll to latest message
	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, []);

	const handleSendMessage = async () => {
		if (!input.trim()) return;

		// Add user message
		const userMessage: ChatMessage = {
			id: `user-${Date.now()}`,
			text: input,
			sender: "user",
			timestamp: new Date(),
		};

		setMessages((prev) => [...prev, userMessage]);
		setInput("");
		setIsLoading(true);

		try {
			// Call chat API
			const response = await askChat(input);

			// Add assistant response
			const assistantMessage: ChatMessage = {
				id: `assistant-${Date.now()}`,
				text: response.response,
				sender: "assistant",
				timestamp: new Date(),
			};

			setMessages((prev) => [...prev, assistantMessage]);
		} catch (error) {
			console.error("Chat error:", error);
			const errorMessage: ChatMessage = {
				id: `error-${Date.now()}`,
				text: "Sorry, there was an error processing your message. Please try again.",
				sender: "assistant",
				timestamp: new Date(),
			};
			setMessages((prev) => [...prev, errorMessage]);
		} finally {
			setIsLoading(false);
		}
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			handleSendMessage();
		}
	};

	return (
		<Card className="flex flex-col h-full">
			<CardHeader>
				<CardTitle>Chat Assistant</CardTitle>
			</CardHeader>
			<CardContent className="flex-1 flex flex-col gap-4">
				{/* Messages Area */}
				<div className="flex-1 bg-muted/30 rounded-lg p-4 overflow-y-auto">
					<div className="flex flex-col gap-3">
						{messages.map((message) => (
							<div
								key={message.id}
								className={`flex ${
									message.sender === "user" ? "justify-end" : "justify-start"
								}`}
							>
								<div
									className={`max-w-xs rounded-lg p-3 border ${
										message.sender === "user"
											? "bg-blue-50 border-blue-200 text-blue-900"
											: "bg-background border-border text-foreground"
									}`}
								>
									<p className="text-sm whitespace-pre-wrap">{message.text}</p>
									<span className="text-xs opacity-60 mt-1 block">
										{message.timestamp.toLocaleTimeString([], {
											hour: "2-digit",
											minute: "2-digit",
										})}
									</span>
								</div>
							</div>
						))}
						{isLoading && (
							<div className="flex justify-start">
								<div className="max-w-xs bg-background rounded-lg p-3 border">
									<p className="text-sm text-muted-foreground">
										🤔 Thinking...
									</p>
								</div>
							</div>
						)}
						<div ref={messagesEndRef} />
					</div>
				</div>

				{/* Input Area */}
				<div className="flex gap-2">
					<Input
						placeholder="Ask about crypto..."
						value={input}
						onChange={(e) => setInput(e.target.value)}
						onKeyDown={handleKeyDown}
						disabled={isLoading}
						className="text-sm"
					/>
					<Button
						size="sm"
						onClick={handleSendMessage}
						disabled={isLoading || !input.trim()}
						className="gap-2"
					>
						<Send className="w-4 h-4" />
						Send
					</Button>
				</div>

				<p className="text-xs text-muted-foreground">
					Try: "What is the price of Bitcoin?" or "Show me the 7-day trend of
					Ethereum"
				</p>
			</CardContent>
		</Card>
	);
}
