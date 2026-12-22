function toDate(value: Date | string): Date {
	return value instanceof Date ? value : new Date(value);
}

/** Whether two values fall on the same local calendar day. */
export function isSameDay(a: Date | string, b: Date | string): boolean {
	const first = toDate(a);
	const second = toDate(b);
	return (
		first.getFullYear() === second.getFullYear() &&
		first.getMonth() === second.getMonth() &&
		first.getDate() === second.getDate()
	);
}

/** Short time for chat rows: "2:45 PM", "Yesterday", or "Dec 20". */
export function formatConversationTime(value: Date | string): string {
	const date = toDate(value);
	const now = new Date();
	if (isSameDay(date, now)) {
		return new Intl.DateTimeFormat("en-US", {
			hour: "numeric",
			minute: "2-digit",
		}).format(date);
	}
	const yesterday = new Date(now);
	yesterday.setDate(now.getDate() - 1);
	if (isSameDay(date, yesterday)) return "Yesterday";
	return new Intl.DateTimeFormat("en-US", {
		month: "short",
		day: "numeric",
	}).format(date);
}

/** Time shown next to a message author: "9:30 AM". */
export function formatMessageTime(value: Date | string): string {
	return new Intl.DateTimeFormat("en-US", {
		hour: "numeric",
		minute: "2-digit",
	}).format(toDate(value));
}

/** Centered divider with time: "Today, 1:00 PM" or "December 20, 2026, 1:00 PM". */
export function formatDayDivider(value: Date | string): string {
	const date = toDate(value);
	return `${formatDayLabel(date)}, ${formatMessageTime(date)}`;
}

/** Centered separator label: "Today", "Yesterday", or "December 20, 2026". */
export function formatDayLabel(value: Date | string): string {
	const date = toDate(value);
	const now = new Date();
	if (isSameDay(date, now)) return "Today";
	const yesterday = new Date(now);
	yesterday.setDate(now.getDate() - 1);
	if (isSameDay(date, yesterday)) return "Yesterday";
	return new Intl.DateTimeFormat("en-US", {
		month: "long",
		day: "numeric",
		year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
	}).format(date);
}
