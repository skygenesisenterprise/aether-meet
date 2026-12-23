import { cn } from "@aether-meet/react";
import {
	CheckIcon,
	CopyIcon,
	CaretDownIcon,
	CaretUpIcon,
} from "@phosphor-icons/react";
import * as React from "react";
import { toast } from "sonner";
import {
	parseMarkdown,
	tokenizeCode,
	type InlineToken,
	type MarkdownBlock,
	type TableAlign,
} from "./meet-markdown";

const COLLAPSED_CODE_LINES = 16;

function copyToClipboard(value: string, success: string) {
	try {
		void navigator.clipboard.writeText(value);
		toast.success(success);
	} catch {
		toast.error("Could not copy to the clipboard.");
	}
}

function InlineContent({ tokens }: { tokens: readonly InlineToken[] }) {
	return (
		<>
			{tokens.map((token, index) => {
				switch (token.type) {
					case "bold":
						return (
							<strong key={index} className="font-semibold text-aether-default">
								{token.text}
							</strong>
						);
					case "italic":
						return (
							<em key={index} className="italic">
								{token.text}
							</em>
						);
					case "strike":
						return (
							<del key={index} className="text-aether-subtle line-through">
								{token.text}
							</del>
						);
					case "code":
						return (
							<code
								key={index}
								className="rounded border border-aether-hairline bg-aether-recessed px-1 py-0.5 font-mono text-[0.8125rem] text-aether-default"
							>
								{token.text}
							</code>
						);
					case "link":
						return (
							<a
								key={index}
								href={token.href}
								target="_blank"
								rel="noopener noreferrer"
								className="font-medium text-aether-brand underline decoration-aether-brand/40 underline-offset-2 hover:decoration-aether-brand focus-visible:ring-2 focus-visible:ring-aether-brand focus-visible:outline-none"
							>
								{token.text}
							</a>
						);
					case "image":
						return (
							// eslint-disable-next-line @next/next/no-img-element
							<img
								key={index}
								src={token.src}
								alt={token.alt}
								loading="lazy"
								referrerPolicy="no-referrer"
								className="my-1.5 max-h-72 max-w-full rounded-md border border-aether-line object-contain"
							/>
						);
					case "mention":
						return (
							<span
								key={index}
								className="rounded bg-aether-brand-subtle px-1 py-0.5 font-medium text-aether-brand"
							>
								{token.text}
							</span>
						);
					case "break":
						return <br key={index} />;
					default:
						return <React.Fragment key={index}>{token.text}</React.Fragment>;
				}
			})}
		</>
	);
}

function CodeBlock({ code, lang }: { code: string; lang: string | null }) {
	const [copied, setCopied] = React.useState(false);
	const [expanded, setExpanded] = React.useState(false);
	const tokens = React.useMemo(() => tokenizeCode(code), [code]);
	const label = lang?.trim() || "text";
	const lines = code.split("\n");
	const collapsible = lines.length > COLLAPSED_CODE_LINES;
	const visibleTokenCount = React.useMemo(() => {
		if (!collapsible || expanded) return tokens.length;
		const visible = lines.slice(0, COLLAPSED_CODE_LINES).join("\n").length;
		let consumed = 0;
		let count = 0;
		for (const token of tokens) {
			consumed += token.text.length;
			count += 1;
			if (consumed >= visible) break;
		}
		return count;
	}, [collapsible, expanded, lines, tokens]);

	const onCopy = () => {
		copyToClipboard(code, "Code copied.");
		setCopied(true);
		window.setTimeout(() => setCopied(false), 1500);
	};

	return (
		<div className="my-2 min-w-0 overflow-hidden rounded-lg border border-aether-line bg-aether-recessed">
			<div className="flex items-center justify-between gap-2 border-b border-aether-hairline px-3 py-1">
				<span className="font-mono text-[11px] tracking-wide text-aether-subtle uppercase">
					{label}
				</span>
				<div className="flex items-center gap-1">
					{collapsible && (
						<button
							type="button"
							onClick={() => setExpanded((value) => !value)}
							aria-expanded={expanded}
							className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-aether-subtle outline-none transition-colors hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
						>
							{expanded ? (
								<CaretUpIcon className="size-3.5" aria-hidden="true" />
							) : (
								<CaretDownIcon className="size-3.5" aria-hidden="true" />
							)}
							{expanded ? "Collapse" : `${lines.length} lines`}
						</button>
					)}
					<button
						type="button"
						onClick={onCopy}
						aria-label={copied ? "Code copied" : "Copy code"}
						className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-aether-subtle outline-none transition-colors hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
					>
						{copied ? (
							<CheckIcon className="size-3.5" aria-hidden="true" />
						) : (
							<CopyIcon className="size-3.5" aria-hidden="true" />
						)}
						{copied ? "Copied" : "Copy"}
					</button>
				</div>
			</div>
			<pre className="m-0 flex overflow-x-auto p-3 font-mono text-xs leading-5">
				{collapsible && (
					<span
						aria-hidden="true"
						className="mr-3 shrink-0 text-right text-aether-subtle select-none"
					>
						{(expanded ? lines : lines.slice(0, COLLAPSED_CODE_LINES))
							.map((_, index) => `${index + 1}\n`)
							.join("")
							.trimEnd()}
					</span>
				)}
				<code className="text-aether-default">
					{tokens.slice(0, visibleTokenCount).map((token, index) => (
						<span
							key={index}
							className={cn(
								token.type === "keyword" && "font-medium text-aether-brand",
								token.type === "string" &&
									"text-emerald-700 dark:text-emerald-300",
								token.type === "number" &&
									"text-amber-700 dark:text-amber-300",
								token.type === "comment" &&
									"text-aether-subtle italic",
							)}
						>
							{token.text}
						</span>
					))}
					{visibleTokenCount < tokens.length && "…"}
				</code>
			</pre>
			{collapsible && (
				<button
					type="button"
					onClick={() => setExpanded((value) => !value)}
					className="block w-full border-t border-aether-hairline px-3 py-1.5 text-[11px] font-medium text-aether-brand outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
				>
					{expanded ? "Show less" : `Show all ${lines.length} lines`}
				</button>
			)}
		</div>
	);
}

function alignClass(align: TableAlign | undefined): string {
	if (align === "center") return "text-center";
	if (align === "right") return "text-right";
	return "text-left";
}

function tableToTsv(block: Extract<MarkdownBlock, { type: "table" }>): string {
	const tokenText = (tokens: InlineToken[]) =>
		tokens.map((token) => ("text" in token ? token.text : "")).join("");
	const rows = [
		block.header.map(tokenText),
		...block.rows.map((row) => row.map(tokenText)),
	];
	return rows.map((row) => row.join("\t")).join("\n");
}

function TableBlock({
	header,
	rows,
	align,
}: Extract<MarkdownBlock, { type: "table" }>) {
	return (
		<div className="my-2 min-w-0 max-w-full">
			<div className="mb-1 flex items-center justify-end">
				<button
					type="button"
					onClick={() =>
						copyToClipboard(
							tableToTsv({ type: "table", header, rows, align }),
							"Table copied.",
						)
					}
					className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-aether-subtle outline-none transition-colors hover:bg-aether-tint hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
				>
					<CopyIcon className="size-3.5" aria-hidden="true" />
					Copy table
				</button>
			</div>
			<div className="min-w-0 max-w-full overflow-x-auto rounded-lg border border-aether-line">
				<table className="w-full border-collapse text-left text-xs">
					<thead className="bg-aether-recessed">
						<tr>
							{header.map((cell, index) => (
								<th
									key={index}
									scope="col"
									className={cn(
										"border-b border-aether-line px-3 py-2 font-semibold whitespace-nowrap text-aether-default",
										alignClass(align[index]),
									)}
								>
									<InlineContent tokens={cell} />
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{rows.map((row, rowIndex) => (
							<tr
								key={rowIndex}
								className="border-b border-aether-hairline last:border-b-0"
							>
								{row.map((cell, cellIndex) => (
									<td
										key={cellIndex}
										className={cn(
											"px-3 py-1.5 align-top leading-5 text-aether-default",
											alignClass(align[cellIndex]),
										)}
									>
										<InlineContent tokens={cell} />
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	);
}

function Block({ block }: { block: MarkdownBlock }) {
	switch (block.type) {
		case "heading": {
			const classes =
				block.level === 1
					? "text-base font-semibold"
					: block.level === 2
						? "text-sm font-semibold"
						: "text-[13px] font-semibold uppercase tracking-wide text-aether-subtle";
			return (
				<p className={cn("mt-2 mb-1 text-aether-default first:mt-0", classes)}>
					<InlineContent tokens={block.tokens} />
				</p>
			);
		}
		case "paragraph":
			return (
				<p className="my-0.5 text-sm leading-6 break-words text-aether-default first:mt-0 last:mb-0">
					<InlineContent tokens={block.tokens} />
				</p>
			);
		case "code":
			return <CodeBlock code={block.code} lang={block.lang} />;
		case "quote":
			return (
				<blockquote className="my-1.5 border-l-2 border-aether-brand/40 pl-3 text-aether-subtle">
					{block.lines.map((tokens, index) => (
						<p
							key={index}
							className="my-0.5 text-sm leading-6 break-words text-inherit"
						>
							<InlineContent tokens={tokens} />
						</p>
					))}
				</blockquote>
			);
		case "list": {
			const ListTag = block.ordered ? "ol" : "ul";
			return (
				<ListTag
					className={cn(
						"my-1 ml-5 space-y-0.5 text-sm leading-6 text-aether-default",
						block.ordered ? "list-decimal" : "list-disc",
					)}
				>
					{block.items.map((tokens, index) => (
						<li key={index} className="break-words pl-0.5">
							<InlineContent tokens={tokens} />
						</li>
					))}
				</ListTag>
			);
		}
		case "table":
			return <TableBlock {...block} />;
		case "divider":
			return <hr className="my-2 border-aether-line" />;
		default:
			return null;
	}
}

/**
 * Rich presentation of a chat message. Complex blocks (code, tables,
 * quotes, lists) stay directly inside the message instead of being wrapped in
 * large cards, following the Teams timeline density and Claude-style content
 * depth.
 */
export function MeetMessageContent({ content }: { content: string }) {
	const blocks = React.useMemo(() => parseMarkdown(content), [content]);
	return (
		<div className="min-w-0">
			{blocks.map((block, index) => (
				<Block key={index} block={block} />
			))}
		</div>
	);
}
