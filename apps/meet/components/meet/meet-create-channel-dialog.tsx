import { Button, Dialog, Input, Textarea } from "@aether-meet/react";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";

/** Creates a real standard channel in a team. */
export function MeetCreateChannelDialog({
	open,
	onOpenChange,
	teamId,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	teamId: string;
}) {
	const router = useRouter();
	const utils = api.useUtils();
	const [name, setName] = React.useState("");
	const [description, setDescription] = React.useState("");

	const createMutation = api.channel.create.useMutation({
		onSuccess: async (channel) => {
			await Promise.all([
				utils.channel.list.invalidate({ teamId }),
				utils.team.get.invalidate({ teamId }),
				utils.team.list.invalidate(),
			]);
			setName("");
			setDescription("");
			onOpenChange(false);
			toast.success("Channel created.");
			void router.push(`/meet/teams/${teamId}/channels/${channel.id}`);
		},
		onError: (error) =>
			toast.error(error.message || "Could not create the channel."),
	});

	React.useEffect(() => {
		if (!open) {
			setName("");
			setDescription("");
		}
	}, [open]);

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		if (!name.trim() || createMutation.isPending) return;
		createMutation.mutate({
			teamId,
			name: name.trim(),
			description: description.trim() || undefined,
			type: "standard",
		});
	};

	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog className="w-full max-w-md p-5">
				<form onSubmit={handleSubmit} className="flex flex-col gap-4">
					<div className="flex items-center justify-between gap-2">
						<Dialog.Title className="text-base font-semibold text-aether-default">
							Create a channel
						</Dialog.Title>
						<Dialog.Close
							render={(props) => (
								<Button {...props} variant="ghost" size="xs">
									Close
								</Button>
							)}
						/>
					</div>
					<Dialog.Description className="text-xs text-aether-subtle">
						Standard channels are open to every team member. Private and shared
						channels are not available yet.
					</Dialog.Description>
					<Input
						label="Channel name"
						placeholder="For example: project-updates"
						value={name}
						onChange={(event) => setName(event.target.value)}
						maxLength={60}
						autoFocus
					/>
					<Textarea
						label="Description"
						placeholder="What is this channel about?"
						value={description}
						onChange={(event) => setDescription(event.target.value)}
						autoResize
						minRows={2}
						maxRows={4}
						maxLength={500}
					/>
					<div className="flex justify-end gap-2">
						<Button
							type="button"
							variant="ghost"
							size="sm"
							className="w-auto"
							onClick={() => onOpenChange(false)}
						>
							Cancel
						</Button>
						<Button
							type="submit"
							variant="primary"
							size="sm"
							className="w-auto"
							loading={createMutation.isPending}
							disabled={!name.trim() || createMutation.isPending}
						>
							Create channel
						</Button>
					</div>
				</form>
			</Dialog>
		</Dialog.Root>
	);
}
