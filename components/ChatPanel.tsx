"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { askChat } from "@/lib/actions";
import { Send } from "lucide-react";
import {
	Conversation,
	ConversationContent,
	ConversationEmptyState,
	ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
	Message,
	MessageContent,
	MessageAvatar,
} from "@/components/ai-elements/message";
import { Textarea } from "@/components/ui/textarea";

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

	const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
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
			<CardContent className="flex-1 flex flex-col gap-4 p-0">
				{/* Conversation Area using AI Elements */}
				<Conversation>
					{messages.length === 0 ? (
						<ConversationEmptyState
							icon="💬"
							title="Start a conversation"
							description="Ask me about cryptocurrency prices, trends, or market data"
						/>
					) : (
						<ConversationContent>
							{messages.map((msg) => (
								<Message
									key={msg.id}
									from={msg.sender === "user" ? "user" : "assistant"}
								>
									<MessageAvatar
										src={
											msg.sender === "user"
												? "https://api.dicebear.com/7.x/avataaars/svg?seed=user"
												: "https://api.dicebear.com/7.x/avataaars/svg?seed=assistant"
										}
										name={msg.sender === "user" ? "You" : "Assistant"}
									/>
									<div className="flex flex-col gap-1">
										<MessageContent variant="contained">
											<p className="whitespace-pre-wrap">{msg.text}</p>
										</MessageContent>
										<span className="text-xs opacity-60 px-4">
											{msg.timestamp.toLocaleTimeString([], {
												hour: "2-digit",
												minute: "2-digit",
											})}
										</span>
									</div>
								</Message>
							))}
							{isLoading && (
								<Message from="assistant">
									<MessageAvatar
										src="https://api.dicebear.com/7.x/avataaars/svg?seed=assistant"
										name="Assistant"
									/>
									<MessageContent variant="contained">
										<p className="text-sm animate-pulse">🤔 Thinking...</p>
									</MessageContent>
								</Message>
							)}
						</ConversationContent>
					)}
					<ConversationScrollButton />
				</Conversation>

				{/* Input Area */}
				<div className="px-4 pb-4 border-t">
					<div className="flex gap-2 mt-4">
						<Textarea
							placeholder="Ask about crypto..."
							value={input}
							onChange={(e) => setInput(e.target.value)}
							onKeyDown={handleKeyDown}
							disabled={isLoading}
							className="text-sm resize-none min-h-10"
							rows={1}
						/>
						<Button
							size="sm"
							onClick={handleSendMessage}
							disabled={isLoading || !input.trim()}
							className="gap-2 self-end"
						>
							<Send className="w-4 h-4" />
							Send
						</Button>
					</div>
					<p className="text-xs text-muted-foreground mt-2">
						Try: "What is the price of Bitcoin?" or "Show me the 7-day trend of
						Ethereum"
					</p>
				</div>
			</CardContent>
		</Card>
	);
}
