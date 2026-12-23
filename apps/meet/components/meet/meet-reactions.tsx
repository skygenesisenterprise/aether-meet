import { Button, DropdownMenu, cn } from "@aether-meet/react";
import { SmileyIcon } from "@phosphor-icons/react";
import type { ReactionSummary } from "./meet-post-types";

export const REACTION_EMOJIS = ["👍", "❤️", "😄", "🎉", "😮", "👀"] as const;

export type ReactionChip = ReactionSummary & {
	reactors?: ReadonlyArray<{ id: string; name: string }>;
};

/**
 * Reaction chips plus an add-reaction menu for a message, post or reply.
 * Toggles are persisted by the conversation or post API.
 */
export function MeetReactions({
	reactions,
	onToggle,
	compact = false,
}: {
	reactions: readonly ReactionChip[];
	onToggle: (emoji: string) => void;
	compact?: boolean;
}) {
	return (
		<div
			className={cn(
				"flex flex-wrap items-center gap-1",
				compact ? "mt-1" : "mt-1.5",
			)}
		>
			{reactions.map((reaction) => {
				const names = reaction.reactors?.map((person) => person.name).join(", ");
				return (
					<button
						key={reaction.emoji}
						type="button"
						onClick={() => onToggle(reaction.emoji)}
						aria-pressed={reaction.reactedByMe}
						aria-label={`React ${reaction.emoji}: ${reaction.count}${
							names ? ` (${names})` : ""
						}`}
						title={names ? `${names} reacted ${reaction.emoji}` : undefined}
						className={cn(
							"inline-flex h-6 items-center gap-1 rounded-full border px-2 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand",
							reaction.reactedByMe
								? "border-aether-brand bg-aether-brand-subtle text-aether-default"
								: "border-aether-line bg-aether-base text-aether-subtle hover:bg-aether-tint",
						)}
					>
						<span aria-hidden="true">{reaction.emoji}</span>
						<span className="tabular-nums">{reaction.count}</span>
					</button>
				);
			})}
			<DropdownMenu>
				<DropdownMenu.Trigger>
					<Button
						variant="ghost"
						shape="square"
						size="xs"
						icon={SmileyIcon}
						aria-label="Add reaction"
					/>
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="start" className="w-auto">
					<div className="flex items-center gap-0.5 p-1">
						{REACTION_EMOJIS.map((emoji) => (
							<button
								key={emoji}
								type="button"
								onClick={() => onToggle(emoji)}
								aria-label={`React with ${emoji}`}
								className="flex size-7 items-center justify-center rounded-md text-base outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
							>
								<span aria-hidden="true">{emoji}</span>
							</button>
						))}
					</div>
				</DropdownMenu.Content>
			</DropdownMenu>
		</div>
	);
}
