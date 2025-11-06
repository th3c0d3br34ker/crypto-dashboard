import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

/**
 * Format a date to a locale time string safely
 * Prevents hydration mismatches by formatting consistently
 */
export function formatTime(date: Date | null | undefined): string {
	if (!date) return "";
	try {
		return new Date(date).toLocaleTimeString([], {
			hour: "2-digit",
			minute: "2-digit",
		});
	} catch {
		return "";
	}
}

/**
 * Format a date to a locale date string safely
 */
export function formatDate(date: Date | null | undefined): string {
	if (!date) return "";
	try {
		return new Date(date).toLocaleDateString("en-US", {
			month: "short",
			day: "numeric",
		});
	} catch {
		return "";
	}
}

/**
 * Format a price value for display
 * @param price - Price as string or number
 * @returns Formatted price string
 */
export function formatPrice(
	price: string | number | null | undefined,
	currencySymbol = "₹",
): string {
	if (!price) return "N/A";
	const num = typeof price === "string" ? parseFloat(price) : price;
	if (Number.isNaN(num)) return "N/A";
	return `${currencySymbol}${num.toLocaleString("en-US", {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	})}`;
}
