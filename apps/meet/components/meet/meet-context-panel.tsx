import { Button, Text } from "@aether-meet/react";
import { XIcon } from "@phosphor-icons/react";
import * as React from "react";

const MIN_WIDTH = 280;
const MAX_WIDTH = 560;
const DEFAULT_WIDTH = 360;

/**
 * Optional contextual side panel (Teams side panel / Claude artifact panel
 * behavior). It can be resized on desktop, closed, and becomes an overlay on
 * narrow screens. Content is supplied by the conversation.
 */
export function MeetContextPanel({
	open,
	onClose,
	title,
	icon,
	children,
}: {
	open: boolean;
	onClose: () => void;
	title: string;
	icon?: React.ReactNode;
	children: React.ReactNode;
}) {
	const [width, setWidth] = React.useState(DEFAULT_WIDTH);
	const dragState = React.useRef<{
		startX: number;
		startWidth: number;
	} | null>(null);

	React.useEffect(() => {
		if (!open) return;
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") onClose();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [open, onClose]);

	if (!open) return null;

	const onResizeStart = (event: React.PointerEvent<HTMLDivElement>) => {
		dragState.current = { startX: event.clientX, startWidth: width };
		event.currentTarget.setPointerCapture(event.pointerId);
	};

	const onResizeMove = (event: React.PointerEvent<HTMLDivElement>) => {
		if (!dragState.current) return;
		const delta = dragState.current.startX - event.clientX;
		setWidth(
			Math.min(
				MAX_WIDTH,
				Math.max(MIN_WIDTH, dragState.current.startWidth + delta),
			),
		);
	};

	const onResizeEnd = (event: React.PointerEvent<HTMLDivElement>) => {
		dragState.current = null;
		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
	};

	return (
		<>
			<button
				type="button"
				aria-label="Close side panel"
				className="fixed inset-0 z-30 bg-black/30 md:hidden"
				onClick={onClose}
			/>
			<aside
				aria-label={title}
				style={{ width }}
				className="fixed inset-y-0 right-0 z-40 flex max-w-[88vw] shrink-0 flex-col border-l border-aether-line bg-aether-base shadow-xl md:relative md:inset-auto md:z-auto md:max-w-none md:shadow-none"
			>
				<div
					role="separator"
					aria-orientation="vertical"
					aria-label="Resize side panel"
					onPointerDown={onResizeStart}
					onPointerMove={onResizeMove}
					onPointerUp={onResizeEnd}
					onPointerCancel={onResizeEnd}
					className="absolute top-0 -left-0.5 hidden h-full w-1 cursor-col-resize bg-transparent transition-colors hover:bg-aether-brand/40 md:block"
				/>
				<div className="flex h-11 shrink-0 items-center gap-2 border-b border-aether-line px-3">
					{icon}
					<Text
						variant="heading"
						as="h2"
						DANGEROUS_className="min-w-0 flex-1 truncate text-sm font-semibold"
					>
						{title}
					</Text>
					<Button
						variant="ghost"
						shape="square"
						size="sm"
						icon={XIcon}
						aria-label={`Close ${title}`}
						onClick={onClose}
					/>
				</div>
				<div className="min-h-0 flex-1 overflow-y-auto p-3">{children}</div>
			</aside>
		</>
	);
}
