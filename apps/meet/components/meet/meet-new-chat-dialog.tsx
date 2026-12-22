import {
	Banner,
	Button,
	Checkbox,
	Dialog,
	Input,
	Loader,
	Text,
} from "@aether-meet/react";
import { WarningCircleIcon } from "@phosphor-icons/react";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import { MeetAvatar } from "./meet-avatar";

/**
 * Creates a real conversation in the active organization context (or a
 * personal chat when no organization is active). No data is simulated: the
 * new conversation is stored by the conversation API.
 */
export function MeetNewChatDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const router = useRouter();
	const utils = api.useUtils();
	const peopleQuery = api.conversation.people.useQuery(undefined, {
		enabled: open,
		retry: false,
	});
	const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
	const [title, setTitle] = React.useState("");

	const createMutation = api.conversation.create.useMutation({
		onSuccess: async ({ id }) => {
			await utils.conversation.list.invalidate();
			setSelectedIds([]);
			setTitle("");
			onOpenChange(false);
			void router.push(`/meet/${id}`);
		},
		onError: (error) => {
			toast.error(error.message || "Could not create the chat.");
		},
	});

	React.useEffect(() => {
		if (!open) {
			setSelectedIds([]);
			setTitle("");
		}
	}, [open]);

	const togglePerson = (id: string, checked: boolean) => {
		setSelectedIds((current) =>
			checked
				? current.includes(id)
					? current
					: [...current, id]
				: current.filter((value) => value !== id),
		);
	};

	const onSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		createMutation.mutate({
			title: title.trim() || undefined,
			memberIds: selectedIds,
		});
	};

	const people = peopleQuery.data ?? [];

	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog className="w-full max-w-md p-5">
				<form onSubmit={onSubmit} className="flex flex-col gap-4">
					<div className="flex items-center justify-between gap-3">
						<Dialog.Title className="text-base font-semibold text-aether-default">
							New chat
						</Dialog.Title>
						<Dialog.Close
							render={(props) => (
								<Button {...props} variant="ghost" size="xs">
									Close
								</Button>
							)}
						/>
					</div>

					<div className="flex flex-col gap-1.5">
						<Text size="sm" bold as="p">
							People
						</Text>
						{peopleQuery.isLoading && (
							<div
								className="flex items-center gap-2 py-2"
								role="status"
								aria-live="polite"
							>
								<Loader size={14} />
								<Text variant="secondary" size="sm" as="span">
									Loading people
								</Text>
							</div>
						)}
						{!peopleQuery.isLoading && peopleQuery.isError && (
							<div className="flex flex-col gap-2">
								<Banner
									variant="error"
									size="sm"
									icon={<WarningCircleIcon className="size-4" />}
									description="Could not load people for this workspace."
								/>
								<Button
									type="button"
									variant="secondary"
									size="sm"
									className="w-auto self-start"
									onClick={() => void peopleQuery.refetch()}
								>
									Retry
								</Button>
							</div>
						)}
						{!peopleQuery.isLoading &&
							!peopleQuery.isError &&
							people.length === 0 && (
								<Text variant="secondary" size="sm" as="p">
									No other people are available in this workspace. The chat will
									be just for you.
								</Text>
							)}
						{!peopleQuery.isLoading &&
							!peopleQuery.isError &&
							people.length > 0 && (
								<ul className="flex max-h-64 flex-col gap-1 overflow-y-auto rounded-lg border border-aether-line bg-aether-base p-1">
									{people.map((person) => (
										<li
											key={person.id}
											className="rounded-md px-2 py-1.5 hover:bg-aether-tint"
										>
											<Checkbox
												label={
													<span className="flex min-w-0 items-center gap-2">
														<MeetAvatar
															name={person.name}
															image={person.image}
															size="sm"
														/>
														<span className="flex min-w-0 flex-col">
															<span className="truncate text-sm font-medium text-aether-default">
																{person.name}
															</span>
															<span className="truncate text-xs text-aether-subtle">
																{person.email}
															</span>
														</span>
													</span>
												}
												checked={selectedIds.includes(person.id)}
												onCheckedChange={(checked) =>
													togglePerson(person.id, checked === true)
												}
											/>
										</li>
									))}
								</ul>
							)}
						{!peopleQuery.isLoading &&
							!peopleQuery.isError &&
							people.length > 0 && (
								<Text variant="secondary" size="xs" as="p">
									If you select no one, the chat is only for you.
								</Text>
							)}
					</div>

					<Input
						label="Chat name (optional)"
						placeholder="For example: Project team"
						value={title}
						onChange={(event) => setTitle(event.target.value)}
						maxLength={120}
						size="base"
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
							disabled={createMutation.isPending}
						>
							Start chat
						</Button>
					</div>
				</form>
			</Dialog>
		</Dialog.Root>
	);
}
