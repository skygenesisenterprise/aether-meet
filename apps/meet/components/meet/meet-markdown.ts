/**
 * Dependency-free, safe Markdown-like parser used for human chat messages.
 * It returns tokens that React renders as elements; raw HTML never reaches
 * the DOM. It covers the patterns people use in professional chat: headings,
 * paragraphs, lists, quotes, tables, fenced code, inline code, emphasis,
 * links, images and @mentions.
 */

export type InlineToken =
	| { type: "text"; text: string }
	| { type: "bold"; text: string }
	| { type: "italic"; text: string }
	| { type: "strike"; text: string }
	| { type: "code"; text: string }
	| { type: "link"; text: string; href: string }
	| { type: "image"; alt: string; src: string }
	| { type: "mention"; text: string }
	| { type: "break" };

export type TableAlign = "left" | "center" | "right" | null;

export type MarkdownBlock =
	| { type: "paragraph"; tokens: InlineToken[] }
	| { type: "heading"; level: 1 | 2 | 3; tokens: InlineToken[] }
	| { type: "code"; lang: string | null; code: string }
	| { type: "quote"; lines: InlineToken[][] }
	| { type: "list"; ordered: boolean; items: InlineToken[][] }
	| {
			type: "table";
			align: TableAlign[];
			header: InlineToken[][];
			rows: InlineToken[][][];
	  }
	| { type: "divider" };

export type CodeTokenType =
	| "plain"
	| "keyword"
	| "string"
	| "comment"
	| "number";

export interface CodeToken {
	type: CodeTokenType;
	text: string;
}

const INLINE_PATTERNS: Array<{
	type: Exclude<InlineToken["type"], "text" | "break">;
	regex: RegExp;
}> = [
	{ type: "code", regex: /^`([^`\n]+)`/ },
	{ type: "image", regex: /^!\[([^\]\n]*)\]\((https?:\/\/[^\s)]+)\)/ },
	{ type: "link", regex: /^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/ },
	{
		type: "link",
		regex: /^(https?:\/\/[^\s<>()]+[^\s<>().,;:!?])/,
	},
	{ type: "bold", regex: /^\*\*([^*\n]+)\*\*/ },
	{ type: "bold", regex: /^__([^_\n]+)__/ },
	{ type: "strike", regex: /^~~([^~\n]+)~~/ },
	{ type: "italic", regex: /^\*([^*\n]+)\*/ },
	{ type: "italic", regex: /^_([^_\n]+)_/ },
	{
		type: "mention",
		regex:
			/^@(?:[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|[A-Za-z0-9_-]+)/,
	},
];

function pushText(tokens: InlineToken[], text: string) {
	if (!text) return;
	const last = tokens[tokens.length - 1];
	if (last?.type === "text") {
		last.text += text;
	} else {
		tokens.push({ type: "text", text });
	}
}

export function parseInline(source: string): InlineToken[] {
	const tokens: InlineToken[] = [];
	let index = 0;

	while (index < source.length) {
		const char = source[index];
		if (char === "\n") {
			tokens.push({ type: "break" });
			index += 1;
			continue;
		}

		const slice = source.slice(index);
		let matched = false;
		for (const pattern of INLINE_PATTERNS) {
			const match = pattern.regex.exec(slice);
			if (!match) continue;

			if (pattern.type === "image") {
				tokens.push({
					type: "image",
					alt: match[1] ?? "",
					src: match[2] ?? "",
				});
			} else if (pattern.type === "link") {
				const href = pattern.regex.source.includes("^\\[") ? match[2] : match[1];
				const text = pattern.regex.source.includes("^\\[")
					? (match[1] ?? "")
					: (match[1] ?? "");
				if (href) {
					tokens.push({ type: "link", text: text || href, href });
				}
			} else if (pattern.type === "mention") {
				tokens.push({ type: "mention", text: match[0] });
			} else {
				tokens.push({ type: pattern.type, text: match[1] ?? "" });
			}

			index += match[0].length;
			matched = true;
			break;
		}
		if (matched) continue;

		pushText(tokens, char ?? "");
		index += 1;
	}

	return tokens;
}

function splitTableRow(line: string): string[] {
	let trimmed = line.trim();
	if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
	if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
	return trimmed.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
	const cells = splitTableRow(line);
	return (
		cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell.trim()))
	);
}

function parseTableAlign(line: string): TableAlign[] {
	return splitTableRow(line).map((cell) => {
		const trimmed = cell.trim();
		const left = trimmed.startsWith(":");
		const right = trimmed.endsWith(":");
		if (left && right) return "center";
		if (right) return "right";
		if (left) return "left";
		return null;
	});
}

function isHorizontalRule(line: string): boolean {
	return /^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line);
}

function isBlockStart(lines: string[], index: number): boolean {
	const line = lines[index] ?? "";
	const next = lines[index + 1] ?? "";
	return (
		line.trimStart().startsWith("```") ||
		/^#{1,6}\s+/.test(line) ||
		line.trimStart().startsWith(">") ||
		/^\s*(?:[-*+]|\d+[.)])\s+/.test(line) ||
		isHorizontalRule(line) ||
		(line.includes("|") && isTableSeparator(next))
	);
}

/**
 * Parse message content into top-level blocks.
 */
export function parseMarkdown(source: string): MarkdownBlock[] {
	const lines = source.replace(/\r\n?/g, "\n").split("\n");
	const blocks: MarkdownBlock[] = [];
	let index = 0;

	while (index < lines.length) {
		const line = lines[index] ?? "";

		if (line.trim() === "") {
			index += 1;
			continue;
		}

		// Fenced code block
		const fence = /^\s*```([^\s`]*)\s*$/.exec(line);
		if (fence) {
			const codeLines: string[] = [];
			index += 1;
			while (index < lines.length && !/^\s*```\s*$/.test(lines[index] ?? "")) {
				codeLines.push(lines[index] ?? "");
				index += 1;
			}
			if (index < lines.length) index += 1; // consume closing fence
			blocks.push({
				type: "code",
				lang: fence[1]?.trim() || null,
				code: codeLines.join("\n"),
			});
			continue;
		}

		// Heading
		const heading = /^(#{1,6})\s+(.*)$/.exec(line);
		if (heading) {
			const level = Math.min(3, heading[1]?.length ?? 1) as 1 | 2 | 3;
			blocks.push({
				type: "heading",
				level,
				tokens: parseInline(heading[2] ?? ""),
			});
			index += 1;
			continue;
		}

		// Horizontal rule
		if (isHorizontalRule(line)) {
			blocks.push({ type: "divider" });
			index += 1;
			continue;
		}

		// Table
		if (line.includes("|") && isTableSeparator(lines[index + 1] ?? "")) {
			const align = parseTableAlign(lines[index + 1] ?? "");
			const header = splitTableRow(line).map((cell) => parseInline(cell));
			const rows: InlineToken[][][] = [];
			index += 2;
			while (
				index < lines.length &&
				(lines[index] ?? "").trim() !== "" &&
				(lines[index] ?? "").includes("|")
			) {
				rows.push(
					splitTableRow(lines[index] ?? "").map((cell) => parseInline(cell)),
				);
				index += 1;
			}
			blocks.push({ type: "table", align, header, rows });
			continue;
		}

		// Blockquote
		if (line.trimStart().startsWith(">")) {
			const quoteLines: InlineToken[][] = [];
			while (
				index < lines.length &&
				(lines[index] ?? "").trimStart().startsWith(">")
			) {
				const raw = (lines[index] ?? "").replace(/^\s*>\s?/, "");
				quoteLines.push(parseInline(raw));
				index += 1;
			}
			blocks.push({ type: "quote", lines: quoteLines });
			continue;
		}

		// List (unordered or ordered)
		const listMatch = /^\s*([-*+]|\d+[.)])\s+(.*)$/.exec(line);
		if (listMatch) {
			const ordered = /^\d/.test(listMatch[1] ?? "");
			const items: InlineToken[][] = [];
			while (index < lines.length) {
				const itemMatch = /^\s*([-*+]|\d+[.)])\s+(.*)$/.exec(
					lines[index] ?? "",
				);
				if (!itemMatch) break;
				if (/^\d/.test(itemMatch[1] ?? "") !== ordered) break;
				items.push(parseInline(itemMatch[2] ?? ""));
				index += 1;
			}
			blocks.push({ type: "list", ordered, items });
			continue;
		}

		// Paragraph: consume until a blank line or a block start
		const paragraphLines: string[] = [];
		while (index < lines.length) {
			const current = lines[index] ?? "";
			if (current.trim() === "") break;
			if (paragraphLines.length > 0 && isBlockStart(lines, index)) break;
			paragraphLines.push(current);
			index += 1;
		}
		blocks.push({
			type: "paragraph",
			tokens: parseInline(paragraphLines.join("\n")),
		});
	}

	return blocks;
}

const CODE_KEYWORDS =
	"const|let|var|function|return|if|else|for|while|do|class|import|from|export|default|async|await|new|try|catch|finally|throw|interface|type|extends|implements|enum|public|private|protected|readonly|static|switch|case|break|continue|typeof|instanceof|in|of|as|void|null|undefined|true|false|this|super|yield|def|lambda|None|True|False|elif|pass|with|print|package|func|struct|select|where|insert|update|delete";

const CODE_TOKEN_REGEX = new RegExp(
	`(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|\\b(\\d+(?:\\.\\d+)?)\\b|\\b(${CODE_KEYWORDS})\\b`,
	"g",
);

/** Lightweight syntax tokenizer for fenced code blocks. */
export function tokenizeCode(code: string): CodeToken[] {
	const tokens: CodeToken[] = [];
	let lastIndex = 0;
	CODE_TOKEN_REGEX.lastIndex = 0;
	let match = CODE_TOKEN_REGEX.exec(code);
	while (match) {
		if (match.index > lastIndex) {
			tokens.push({
				type: "plain",
				text: code.slice(lastIndex, match.index),
			});
		}
		const type: CodeTokenType = match[1]
			? "comment"
			: match[2]
				? "string"
				: match[3]
					? "number"
					: "keyword";
		tokens.push({ type, text: match[0] });
		lastIndex = match.index + match[0].length;
		match = CODE_TOKEN_REGEX.exec(code);
	}
	if (lastIndex < code.length) {
		tokens.push({ type: "plain", text: code.slice(lastIndex) });
	}
	return tokens;
}
