import { Button, Dialog } from "@aether-meet/react";
import * as React from "react";

/**
 * Shared confirmation dialog for destructive actions. Uses the library
 * Dialog primitive and keeps the loading state on the confirm button.
 */
export function MeetConfirmDialog({
	open,
	onOpenChange,
	title,
	description,
	confirmLabel,
	onConfirm,
	loading = false,
	destructive = false,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description: string;
	confirmLabel: string;
	onConfirm: () => void | Promise<void>;
	loading?: boolean;
	destructive?: boolean;
}) {
	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog className="w-full max-w-sm p-5">
				<div className="flex flex-col gap-2">
					<Dialog.Title className="text-base font-semibold text-aether-default">
						{title}
					</Dialog.Title>
					<p className="text-sm leading-5 text-aether-subtle">{description}</p>
					<div className="mt-3 flex justify-end gap-2">
						<Button
							type="button"
							variant="ghost"
							size="sm"
							className="w-auto"
							disabled={loading}
							onClick={() => onOpenChange(false)}
						>
							Cancel
						</Button>
						<Button
							type="button"
							variant={destructive ? "destructive" : "primary"}
							size="sm"
							className="w-auto"
							loading={loading}
							disabled={loading}
							onClick={() => void onConfirm()}
						>
							{confirmLabel}
						</Button>
					</div>
				</div>
			</Dialog>
		</Dialog.Root>
	);
}
