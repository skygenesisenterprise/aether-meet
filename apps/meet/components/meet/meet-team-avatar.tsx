import { cn } from "@aether-meet/react";
import * as React from "react";

function getInitials(name: string): string {
	const words = name.trim().split(/\s+/).filter(Boolean);
	const first = words[0]?.[0] ?? "";
	const second = words[1]?.[0] ?? "";
	return (
		(words.length > 1 ? `${first}${second}` : name.trim().slice(0, 2)).toUpperCase() ||
		"?"
	);
}

const SIZE_CLASSES = {
	xs: "size-5 text-[0.5rem] rounded",
	sm: "size-7 text-[0.625rem] rounded-md",
	base: "size-9 text-xs rounded-md",
	lg: "size-12 text-sm rounded-lg",
} as const;

/** Square-ish team avatar with image fallback to initials. */
export function MeetTeamAvatar({
	name,
	image,
	size = "base",
	className,
}: {
	name: string;
	image?: string | null;
	size?: keyof typeof SIZE_CLASSES;
	className?: string;
}) {
	const [failed, setFailed] = React.useState(false);
	const showImage = Boolean(image) && !failed;
	return (
		<span
			className={cn(
				"inline-flex shrink-0 items-center justify-center overflow-hidden bg-aether-brand font-semibold text-aether-white select-none",
				SIZE_CLASSES[size],
				className,
			)}
			aria-hidden="true"
		>
			{showImage ? (
				<img
					src={image ?? undefined}
					alt=""
					className="size-full object-cover"
					referrerPolicy="no-referrer"
					onError={() => setFailed(true)}
				/>
			) : (
				getInitials(name)
			)}
		</span>
	);
}
