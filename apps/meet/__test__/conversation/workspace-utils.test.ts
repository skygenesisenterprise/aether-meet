import { describe, expect, it } from "vitest";
import {
	applyMessageFormat,
	filterConversationMessages,
	getConversationTypeLabel,
	getGreetingForHour,
	insertTextAtSelection,
} from "@/components/meet/meet-conversation-utils";
import {
	parseInline,
	parseMarkdown,
	tokenizeCode,
} from "@/components/meet/meet-markdown";

const messages = [
	{
		content: "Deploy is ready for review",
		author: { name: "Ada Lovelace", email: "ada@example.com" },
	},
	{
		content: "Thanks, checking the build now",
		author: { name: "Grace Hopper", email: "grace@example.com" },
	},
];

describe("conversation workspace helpers", () => {
	it("returns a time-of-day greeting", () => {
		expect(getGreetingForHour(8)).toBe("Good morning");
		expect(getGreetingForHour(14)).toBe("Good afternoon");
		expect(getGreetingForHour(21)).toBe("Good evening");
	});

	it("distinguishes private notes, groups and direct chats", () => {
		expect(getConversationTypeLabel({ kind: "dm", memberCount: 1 })).toBe(
			"Notes",
		);
		expect(getConversationTypeLabel({ kind: "group", memberCount: 4 })).toBe(
			"Group",
		);
		expect(getConversationTypeLabel({ kind: "direct", memberCount: 2 })).toBe(
			"Chat",
		);
	});

	it("filters messages by content and author identity", () => {
		expect(filterConversationMessages(messages, "  BUILD ")).toEqual([
			messages[1],
		]);
		expect(filterConversationMessages(messages, "ada@example.com")).toEqual([
			messages[0],
		]);
		expect(filterConversationMessages(messages, "Grace")).toEqual([messages[1]]);
		expect(filterConversationMessages(messages, "missing")).toEqual([]);
		expect(filterConversationMessages(messages, "   ")).toEqual(messages);
	});

	it("inserts mentions and emoji at the caret", () => {
		expect(insertTextAtSelection("Hello ", 6, 6, "@Ada ")).toEqual({
			value: "Hello @Ada ",
			selectionStart: 11,
			selectionEnd: 11,
		});
		expect(insertTextAtSelection("Hello world", 6, 11, "team")).toEqual({
			value: "Hello team",
			selectionStart: 10,
			selectionEnd: 10,
		});
	});

	it("applies Markdown formatting around the selection", () => {
		const bold = applyMessageFormat("hello world", 6, 11, "bold");
		expect(bold.value).toBe("hello **world**");
		expect(bold.value.slice(bold.selectionStart, bold.selectionEnd)).toBe(
			"world",
		);
		const code = applyMessageFormat("run x", 4, 5, "code");
		expect(code.value).toBe("run `x`");
		const block = applyMessageFormat("const x = 1;", 0, 12, "codeBlock");
		expect(block.value).toBe("```\nconst x = 1;\n```");
	});

	it("applies line prefixes to selected lines", () => {
		expect(applyMessageFormat("one\ntwo", 0, 7, "quote").value).toBe(
			"> one\n> two",
		);
		expect(applyMessageFormat("one\ntwo", 0, 7, "bullet").value).toBe(
			"- one\n- two",
		);
		expect(applyMessageFormat("one\ntwo", 0, 7, "numbered").value).toBe(
			"1. one\n2. two",
		);
	});
});

describe("message Markdown parsing", () => {
	it("parses headings, paragraphs, lists, quotes, tables and fenced code", () => {
		const blocks = parseMarkdown(
			"# Title\n\nHello **world**\n\n- one\n- two\n\n> quote\n\n| A | B |\n| --- | ---: |\n| 1 | 2 |\n\n```ts\nconst x = 1;\n```",
		);
		expect(blocks.map((block) => block.type)).toEqual([
			"heading",
			"paragraph",
			"list",
			"quote",
			"table",
			"code",
		]);
		const table = blocks.find((block) => block.type === "table");
		expect(table?.type === "table" && table.rows[0]?.length).toBe(2);
		const code = blocks.find((block) => block.type === "code");
		expect(code?.type === "code" && code.lang).toBe("ts");
	});

	it("parses inline code, emphasis, links, images and mentions", () => {
		expect(parseInline("Hi @Ada `x` **bold** _ital_ ~~old~~ [docs](https://example.com) ![](https://example.com/a.png)")).toEqual([
			{ type: "text", text: "Hi " },
			{ type: "mention", text: "@Ada" },
			{ type: "text", text: " " },
			{ type: "code", text: "x" },
			{ type: "text", text: " " },
			{ type: "bold", text: "bold" },
			{ type: "text", text: " " },
			{ type: "italic", text: "ital" },
			{ type: "text", text: " " },
			{ type: "strike", text: "old" },
			{ type: "text", text: " " },
			{ type: "link", text: "docs", href: "https://example.com" },
			{ type: "text", text: " " },
			{ type: "image", alt: "", src: "https://example.com/a.png" },
		]);
	});

	it("rejects unsafe links and tokenizes code for coloring", () => {
		const tokens = parseInline("javascript:alert(1)");
		expect(tokens.every((token) => token.type === "text")).toBe(true);
		const codeTokens = tokenizeCode("// note\nconst x = \"ok\";");
		expect(codeTokens.some((token) => token.type === "comment")).toBe(true);
		expect(codeTokens.some((token) => token.type === "keyword")).toBe(true);
		expect(codeTokens.some((token) => token.type === "string")).toBe(true);
	});
});
