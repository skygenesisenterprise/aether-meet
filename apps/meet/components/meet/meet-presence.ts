export type PresenceStatus =
	| "available"
	| "busy"
	| "do-not-disturb"
	| "away"
	| "offline";

export interface PresenceOption {
	value: PresenceStatus;
	label: string;
	/** Semantic token class for the presence dot. */
	dotClassName: string;
}

export const PRESENCE_OPTIONS: readonly PresenceOption[] = [
	{
		value: "available",
		label: "Available",
		dotClassName: "bg-aether-success",
	},
	{ value: "busy", label: "Busy", dotClassName: "bg-aether-danger" },
	{
		value: "do-not-disturb",
		label: "Do not disturb",
		dotClassName: "bg-aether-danger",
	},
	{ value: "away", label: "Away", dotClassName: "bg-aether-warning" },
	{
		value: "offline",
		label: "Offline",
		dotClassName: "bg-aether-badge-neutral",
	},
];

const DEFAULT_PRESENCE: PresenceOption = {
	value: "offline",
	label: "Offline",
	dotClassName: "bg-aether-badge-neutral",
};

export function getPresenceOption(status: PresenceStatus): PresenceOption {
	return (
		PRESENCE_OPTIONS.find((option) => option.value === status) ??
		DEFAULT_PRESENCE
	);
}
