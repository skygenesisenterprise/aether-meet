import { Input, cn } from "@aether-meet/react";
import type { EmojiMartData } from "@emoji-mart/data";
import type { Icon } from "@phosphor-icons/react";
import {
	AirplaneIcon,
	FlagIcon,
	ForkKnifeIcon,
	HeartIcon,
	LightbulbIcon,
	MagnifyingGlassIcon,
	SmileyIcon,
	SoccerBallIcon,
	SpinnerGapIcon,
	TreeIcon,
} from "@phosphor-icons/react";
import * as React from "react";

const CATEGORY_META: Record<string, { label: string; icon: Icon }> = {
	people: { label: "Smileys and people", icon: SmileyIcon },
	nature: { label: "Animals and nature", icon: TreeIcon },
	foods: { label: "Food and drink", icon: ForkKnifeIcon },
	activity: { label: "Activity", icon: SoccerBallIcon },
	places: { label: "Travel and places", icon: AirplaneIcon },
	objects: { label: "Objects", icon: LightbulbIcon },
	symbols: { label: "Symbols", icon: HeartIcon },
	flags: { label: "Flags", icon: FlagIcon },
};

const DEFAULT_RECENT_KEY = "aether-meet:recent-reactions";

let emojiDataPromise: Promise<EmojiMartData> | null = null;
function loadEmojiData(): Promise<EmojiMartData> {
	if (!emojiDataPromise) {
		emojiDataPromise = import("@/lib/emoji-catalog.json").then(
			(mod) => (mod.default ?? mod) as unknown as EmojiMartData,
		);
	}
	return emojiDataPromise;
}

interface CatalogEmoji {
	id: string;
	native: string;
	name: string;
	keywords: string[];
}

/**
 * Full emoji catalog from the third-party `@emoji-mart/data` dataset
 * (Unicode 15 native emojis). Shared by the reaction picker and the
 * conversation composer emoji menus.
 */
export function EmojiCatalogPicker({
	onPick,
	recentKey = DEFAULT_RECENT_KEY,
	searchLabel = "Find a reaction",
	placeholder = "Find a reaction",
	recentLimit = 12,
}: {
	onPick: (emoji: string) => void;
	recentKey?: string;
	searchLabel?: string;
	placeholder?: string;
	recentLimit?: number;
}) {
	const [data, setData] = React.useState<EmojiMartData | null>(null);
	const [loadError, setLoadError] = React.useState(false);
	const [query, setQuery] = React.useState("");
	const [activeCategory, setActiveCategory] = React.useState("people");
	const [recent, setRecent] = React.useState<string[]>([]);

	React.useEffect(() => {
		let active = true;
		loadEmojiData()
			.then((loaded) => {
				if (active) setData(loaded);
			})
			.catch(() => {
				if (active) setLoadError(true);
			});
		return () => {
			active = false;
		};
	}, []);

	React.useEffect(() => {
		try {
			const stored = window.localStorage.getItem(recentKey);
			if (stored) {
				const parsed: unknown = JSON.parse(stored);
				if (Array.isArray(parsed)) {
					setRecent(
						parsed.filter((value): value is string => typeof value === "string"),
					);
				}
			}
		} catch {
			// Ignore unreadable localStorage content.
		}
	}, [recentKey]);

	const categories = React.useMemo(() => {
		if (!data) return [];
		return data.categories
			.map((category) => ({
				id: category.id,
				meta: CATEGORY_META[category.id] ?? {
					label: category.id,
					icon: SmileyIcon,
				},
				emojis: category.emojis
					.map((id) => data.emojis[id])
					.filter((emoji): emoji is NonNullable<typeof emoji> =>
						Boolean(emoji?.skins[0]?.native),
					)
					.map<CatalogEmoji>((emoji) => ({
						id: emoji.id,
						native: emoji.skins[0]!.native,
						name: emoji.name,
						keywords: emoji.keywords,
					})),
			}))
			.filter((category) => category.emojis.length > 0);
	}, [data]);

	const normalized = query.trim().toLowerCase();
	const active = categories.find((category) => category.id === activeCategory) ??
		categories[0];
	const results = React.useMemo(() => {
		if (!normalized || !data) return [];
		return Object.values(data.emojis)
			.filter((emoji) => {
				if (!emoji.skins[0]?.native) return false;
				return (
					emoji.name.toLowerCase().includes(normalized) ||
					emoji.id.toLowerCase().includes(normalized) ||
					emoji.keywords.some((keyword) =>
						keyword.toLowerCase().includes(normalized),
					)
				);
			})
			.map<CatalogEmoji>((emoji) => ({
				id: emoji.id,
				native: emoji.skins[0]!.native,
				name: emoji.name,
				keywords: emoji.keywords,
			}))
			.slice(0, 240);
	}, [data, normalized]);

	const choose = (emoji: string) => {
		const next = [emoji, ...recent.filter((item) => item !== emoji)].slice(
			0,
			recentLimit,
		);
		setRecent(next);
		try {
			window.localStorage.setItem(recentKey, JSON.stringify(next));
		} catch {
			// Recent emojis are an enhancement; ignore storage errors.
		}
		onPick(emoji);
	};

	const visible = normalized ? results : (active?.emojis ?? []);
	const heading = normalized
		? "Results"
		: (active?.meta.label ?? "Smileys and people");

	return (
		<div className="flex w-[320px] max-w-[86vw] flex-col gap-2 p-2">
			<div className="relative">
				<MagnifyingGlassIcon
					className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-aether-subtle"
					aria-hidden="true"
				/>
				<Input
					size="sm"
					aria-label={searchLabel}
					placeholder={placeholder}
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					className="w-full pl-8"
				/>
			</div>

			{!normalized && recent.length > 0 && (
				<div className="flex flex-col gap-1">
					<div className="text-[11px] font-semibold text-aether-subtle">
						Recent
					</div>
					<div className="grid grid-cols-8 gap-0.5">
						{recent.map((emoji) => (
							<button
								key={emoji}
								type="button"
								aria-label={`Insert ${emoji}`}
								onClick={() => choose(emoji)}
								className="flex size-8 items-center justify-center rounded-md text-lg outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
							>
								<span aria-hidden="true">{emoji}</span>
							</button>
						))}
					</div>
				</div>
			)}

			<div className="text-[11px] font-semibold text-aether-subtle">
				{heading}
			</div>

			{loadError ? (
				<p className="py-3 text-center text-xs text-aether-subtle">
					Could not load the emoji catalog.
				</p>
			) : !data ? (
				<div
					className="flex items-center justify-center gap-2 py-4 text-xs text-aether-subtle"
					role="status"
					aria-live="polite"
				>
					<SpinnerGapIcon
						className="size-4 animate-spin"
						aria-hidden="true"
					/>
					Loading emojis
				</div>
			) : (
				<div className="grid max-h-56 grid-cols-8 gap-0.5 overflow-y-auto">
					{visible.length === 0 ? (
						<p className="col-span-8 py-3 text-center text-xs text-aether-subtle">
							No emoji found
						</p>
					) : (
						visible.map((emoji) => (
							<button
								key={emoji.id}
								type="button"
								title={emoji.name}
								aria-label={`Insert ${emoji.name}`}
								onClick={() => choose(emoji.native)}
								className="flex size-8 items-center justify-center rounded-md text-lg outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
							>
								<span aria-hidden="true">{emoji.native}</span>
							</button>
						))
					)}
				</div>
			)}

			<div className="flex items-center justify-between gap-0.5 border-t border-aether-hairline pt-1.5">
				{categories.map((category) => {
					const CategoryIcon = category.meta.icon;
					const selected = !normalized && active?.id === category.id;
					return (
						<button
							key={category.id}
							type="button"
							aria-label={category.meta.label}
							aria-pressed={selected}
							onClick={() => {
								setActiveCategory(category.id);
								setQuery("");
							}}
							className={cn(
								"flex size-7 items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand",
								selected
									? "bg-aether-tint text-aether-default"
									: "text-aether-subtle hover:bg-aether-tint hover:text-aether-default",
							)}
						>
							<CategoryIcon className="size-4" aria-hidden="true" />
						</button>
					);
				})}
			</div>
		</div>
	);
}
