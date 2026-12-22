export interface ConversationLike {
	kind?: string | null;
	memberCount: number;
}

export interface MessageLike {
	content: string;
	author: { name: string; email: string };
}

export interface TextSelectionEdit {
	value: string;
	selectionStart: number;
	selectionEnd: number;
}

export type MessageFormat =
	| "bold"
	| "italic"
	| "strike"
	| "code"
	| "codeBlock"
	| "quote"
	| "bullet"
	| "numbered";

function clamp(value: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, value));
}

/** Replace the selected range and place the caret after the inserted text. */
export function insertTextAtSelection(
	value: string,
	start: number,
	end: number,
	text: string,
): TextSelectionEdit {
	const safeStart = clamp(start, 0, value.length);
	const safeEnd = clamp(end, safeStart, value.length);
	const cursor = safeStart + text.length;
	return {
		value: `${value.slice(0, safeStart)}${text}${value.slice(safeEnd)}`,
		selectionStart: cursor,
		selectionEnd: cursor,
	};
}

const INLINE_MARKERS: Partial<Record<MessageFormat, string>> = {
	bold: "**",
	italic: "_",
	strike: "~~",
	code: "`",
};

/** Apply a Markdown formatting action to the current composer selection. */
export function applyMessageFormat(
	value: string,
	start: number,
	end: number,
	format: MessageFormat,
): TextSelectionEdit {
	const safeStart = clamp(start, 0, value.length);
	const safeEnd = clamp(end, safeStart, value.length);
	const selected = value.slice(safeStart, safeEnd);

	const marker = INLINE_MARKERS[format];
	if (marker) {
		const next = `${value.slice(0, safeStart)}${marker}${selected}${marker}${value.slice(safeEnd)}`;
		return {
			value: next,
			selectionStart: safeStart + marker.length,
			selectionEnd: safeEnd + marker.length,
		};
	}

	if (format === "codeBlock") {
		const fence = "```";
		const inner = selected || "";
		const block = `${fence}\n${inner}\n${fence}`;
		const next = `${value.slice(0, safeStart)}${block}${value.slice(safeEnd)}`;
		return {
			value: next,
			selectionStart: safeStart + fence.length + 1,
			selectionEnd: safeStart + fence.length + 1 + inner.length,
		};
	}

	const prefix = format === "quote" ? "> " : format === "bullet" ? "- " : "";
	const lineStart = value.lastIndexOf("\n", safeStart - 1) + 1;
	const nextLineBreak = value.indexOf("\n", safeEnd);
	const lineEnd = nextLineBreak === -1 ? value.length : nextLineBreak;
	const segment = value.slice(lineStart, lineEnd);
	const prefixed = segment
		.split("\n")
		.map((line, index) =>
			format === "numbered" ? `${index + 1}. ${line}` : `${prefix}${line}`,
		)
		.join("\n");
	const next = `${value.slice(0, lineStart)}${prefixed}${value.slice(lineEnd)}`;
	return {
		value: next,
		selectionStart: lineStart,
		selectionEnd: lineStart + prefixed.length,
	};
}

/** Time-of-day greeting used by the /meet conversation home. */
export function getGreetingForHour(hour: number): string {
	if (hour < 12) return "Good morning";
	if (hour < 18) return "Good afternoon";
	return "Good evening";
}

/** Human-readable type label, keeping private notes distinct from groups. */
export function getConversationTypeLabel(conversation: ConversationLike): string {
	if (conversation.memberCount <= 1) return "Notes";
	return conversation.kind === "group" ? "Group" : "Chat";
}

/** Client-side in-conversation search on message text and author identity. */
export function filterConversationMessages<T extends MessageLike>(
	messages: readonly T[],
	query: string,
): T[] {
	const normalized = query.trim().toLowerCase();
	if (!normalized) return [...messages];
	return messages.filter((message) => {
		const haystack =
			`${message.content} ${message.author.name} ${message.author.email}`.toLowerCase();
		return haystack.includes(normalized);
	});
}

