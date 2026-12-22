import {
	Button,
	Dialog,
	Input,
	Switch,
	Textarea,
} from "@aether-meet/react";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";

/** Creates a real persisted team with its default General channel. */
export function MeetCreateTeamDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const router = useRouter();
	const utils = api.useUtils();
	const [name, setName] = React.useState("");
	const [description, setDescription] = React.useState("");
	const [listed, setListed] = React.useState(true);

	const createMutation = api.team.create.useMutation({
		onSuccess: async ({ id }) => {
			await Promise.all([
				utils.team.list.invalidate(),
				utils.team.discover.invalidate(),
			]);
			setName("");
			setDescription("");
			setListed(true);
			onOpenChange(false);
			void router.push(`/meet/teams/${id}`);
		},
		onError: (error) => {
			toast.error(error.message || "Could not create the team.");
		},
	});

	React.useEffect(() => {
		if (!open) {
			setName("");
			setDescription("");
			setListed(true);
		}
	}, [open]);

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		if (!name.trim() || createMutation.isPending) return;
		createMutation.mutate({
			name: name.trim(),
			description: description.trim() || undefined,
			visibility: listed ? "organization" : "private",
		});
	};

	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog className="w-full max-w-md p-5">
				<form onSubmit={handleSubmit} className="flex flex-col gap-4">
					<div className="flex items-center justify-between gap-3">
						<Dialog.Title className="text-base font-semibold text-aether-default">
							Create a team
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
						A General channel is created automatically. You can invite members
						after the team exists.
					</Dialog.Description>
					<Input
						label="Team name"
						placeholder="For example: Product team"
						value={name}
						onChange={(event) => setName(event.target.value)}
						maxLength={100}
						autoFocus
					/>
					<Textarea
						label="Description"
						placeholder="What is this team for?"
						value={description}
						onChange={(event) => setDescription(event.target.value)}
						autoResize
						minRows={2}
						maxRows={5}
						maxLength={1000}
					/>
					<Switch
						label="List this team in Discover"
						checked={listed}
						onCheckedChange={setListed}
					/>
					<p className="text-xs text-aether-subtle">
						Private teams are hidden from Discover. Invitations are still
						required to join.
					</p>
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
							Create team
						</Button>
					</div>
				</form>
			</Dialog>
		</Dialog.Root>
	);
}
