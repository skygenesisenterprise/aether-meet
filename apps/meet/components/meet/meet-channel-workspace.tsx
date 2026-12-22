import {
	Badge,
	Banner,
	Button,
	Dialog,
	DropdownMenu,
	Empty,
	Input,
	Loader,
	Tabs,
	Text,
	Textarea,
} from "@aether-meet/react";
import {
	ArrowLeftIcon,
	CopyIcon,
	DotsThreeIcon,
	FolderIcon,
	HashIcon,
	PencilSimpleIcon,
	TrashIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import { useMeetAccount } from "./meet-account-provider";
import { MeetChannelFeed } from "./meet-channel-feed";
import { MeetConfirmDialog } from "./meet-confirm-dialog";

/**
 * Channel workspace: header with type and contextual menu, Posts/Files tabs,
 * edit dialog and guarded destructive actions.
 */
export function MeetChannelWorkspace({
	teamId,
	channelId,
}: {
	teamId: string;
	channelId: string;
}) {
	const router = useRouter();
	const utils = api.useUtils();
	const { user } = useMeetAccount();
	const [editOpen, setEditOpen] = React.useState(false);
	const [deleteOpen, setDeleteOpen] = React.useState(false);
	const [name, setName] = React.useState("");
	const [description, setDescription] = React.useState("");
	const editFromQueryHandled = React.useRef(false);

	const channelQuery = api.channel.get.useQuery(
		{ channelId },
		{ enabled: Boolean(channelId), refetchInterval: 8000, retry: false },
	);

	const invalidate = async () => {
		await Promise.all([
			utils.channel.get.invalidate({ channelId }),
			utils.channel.list.invalidate({ teamId }),
			utils.team.get.invalidate(),
			utils.team.list.invalidate(),
		]);
	};

	const updateMutation = api.channel.update.useMutation({
		onSuccess: async () => {
			await invalidate();
			setEditOpen(false);
			toast.success("Channel updated.");
		},
		onError: (error) =>
			toast.error(error.message || "Could not update the channel."),
	});
	const deleteMutation = api.channel.delete.useMutation({
		onSuccess: async () => {
			setDeleteOpen(false);
			await invalidate();
			toast.success("Channel deleted.");
			void router.push(`/meet/teams/${teamId}`);
		},
		onError: (error) =>
			toast.error(error.message || "Could not delete the channel."),
	});
	const primaryMutation = api.channel.setPrimary.useMutation({
		onSuccess: async () => {
			await invalidate();
			toast.success("Primary channel updated.");
		},
		onError: (error) =>
			toast.error(error.message || "Could not update the primary channel."),
	});

	React.useEffect(() => {
		if (
			editFromQueryHandled.current ||
			!channelQuery.data ||
			router.query.edit !== "1"
		) {
			return;
		}
		editFromQueryHandled.current = true;
		setName(channelQuery.data.channel.name);
		setDescription(channelQuery.data.channel.description);
		setEditOpen(true);
		const nextQuery = { ...router.query };
		delete nextQuery.edit;
		void router.replace(
			{ pathname: router.pathname, query: nextQuery },
			undefined,
			{ shallow: true, scroll: false },
		);
	}, [channelQuery.data, router]);

	const channelTab = router.query.tab === "files" ? "files" : "posts";

	const handleTabChange = (value: string) => {
		const nextQuery = { ...router.query };
		if (value === "files") nextQuery.tab = "files";
		else delete nextQuery.tab;
		void router.replace(
			{ pathname: router.pathname, query: nextQuery },
			undefined,
			{ shallow: true, scroll: false },
		);
	};

	if (channelQuery.isLoading) {
		return (
			<div
				className="flex h-full flex-1 items-center justify-center gap-2"
				role="status"
				aria-live="polite"
			>
				<Loader size={16} />
				<Text variant="secondary" size="sm" as="span">
					Loading channel
				</Text>
			</div>
		);
	}

	if (channelQuery.isError || !channelQuery.data) {
		return (
			<div className="flex h-full flex-1 flex-col">
				<div className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-4">
					<Text variant="heading" as="h1" DANGEROUS_className="text-sm font-semibold">
						Channel
					</Text>
				</div>
				<div className="flex min-h-0 flex-1 items-center justify-center p-6">
					{channelQuery.error?.data?.code === "NOT_FOUND" ? (
						<Empty
							size="base"
							className="max-w-md"
							icon={
								<HashIcon
									className="size-10 text-aether-subtle"
									aria-hidden="true"
								/>
							}
							title="Channel not found"
							description="This channel does not exist or you do not have access to it."
							contents={
								<Button
									variant="secondary"
									size="sm"
									icon={ArrowLeftIcon}
									className="w-auto"
									onClick={() => void router.push("/meet/teams")}
								>
									Back to Teams
								</Button>
							}
						/>
					) : (
						<div className="w-full max-w-md">
							<Banner
								variant="error"
								size="sm"
								icon={<WarningCircleIcon className="size-4" />}
								description="Could not load this channel."
							/>
							<Button
								variant="secondary"
								size="sm"
								className="mt-2 w-auto"
								onClick={() => void channelQuery.refetch()}
							>
								Retry
							</Button>
						</div>
					)}
				</div>
			</div>
		);
	}

	const { channel, team, teamRole } = channelQuery.data;
	const canManage = teamRole === "owner" || teamRole === "co-owner";
	const typeLabel =
		channel.type === "private"
			? "Private"
			: channel.type === "shared"
				? "Shared"
				: "Standard";

	const openEdit = () => {
		setName(channel.name);
		setDescription(channel.description);
		setEditOpen(true);
	};

	const saveChannel = (event: React.FormEvent) => {
		event.preventDefault();
		if (!name.trim() || updateMutation.isPending) return;
		updateMutation.mutate({
			channelId,
			name: name.trim(),
			description: description.trim(),
		});
	};

	const copyChannelLink = async () => {
		try {
			await navigator.clipboard.writeText(
				`${window.location.origin}/meet/teams/${teamId}/channels/${channelId}`,
			);
			toast.success("Channel link copied.");
		} catch {
			toast.error("Could not copy the channel link.");
		}
	};

	const currentUser = user
		? {
				name: user.name ?? user.email ?? "You",
				image: user.image ?? null,
			}
		: null;

	return (
		<div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
			<div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-aether-line bg-aether-base px-3 py-2 sm:px-4">
				<Button
					variant="ghost"
					shape="square"
					size="sm"
					icon={ArrowLeftIcon}
					aria-label={`Back to ${team.name}`}
					onClick={() => void router.push(`/meet/teams/${teamId}`)}
				/>
				<HashIcon className="size-4 shrink-0 text-aether-subtle" aria-hidden="true" />
				<div className="min-w-0 flex-1">
					<div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
						<Text
							variant="heading"
							as="h1"
							DANGEROUS_className="min-w-0 truncate text-sm font-semibold"
						>
							{channel.name}
						</Text>
						<Badge variant="outline" className="shrink-0">
							{typeLabel}
						</Badge>
						{channel.isPrimary && (
							<Badge variant="secondary" className="shrink-0">
								Primary
							</Badge>
						)}
						<Link
							href={`/meet/teams/${teamId}`}
							className="hidden shrink-0 text-xs text-aether-subtle hover:text-aether-default hover:underline sm:inline"
						>
							{team.name}
						</Link>
					</div>
					{channel.description && (
						<p className="truncate text-xs text-aether-subtle">
							{channel.description}
						</p>
					)}
				</div>
				<DropdownMenu>
					<DropdownMenu.Trigger>
						<Button
							variant="ghost"
							shape="square"
							size="sm"
							icon={DotsThreeIcon}
							aria-label="Channel actions"
						/>
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" className="w-56">
						<DropdownMenu.Item icon={CopyIcon} onClick={() => void copyChannelLink()}>
							Copy channel link
						</DropdownMenu.Item>
						{canManage && (
							<DropdownMenu.Item icon={PencilSimpleIcon} onClick={openEdit}>
								Edit channel
							</DropdownMenu.Item>
						)}
						{canManage && (
							<DropdownMenu.Item
								disabled={channel.isPrimary || primaryMutation.isPending}
								onClick={() => primaryMutation.mutate({ channelId })}
							>
								Set as primary channel
							</DropdownMenu.Item>
						)}
						{canManage && <DropdownMenu.Separator />}
						{canManage && (
							<DropdownMenu.Item
								icon={TrashIcon}
								variant="danger"
								disabled={channel.isPrimary || deleteMutation.isPending}
								onClick={() => setDeleteOpen(true)}
							>
								{channel.isPrimary
									? "Primary channel cannot be deleted"
									: "Delete channel"}
							</DropdownMenu.Item>
						)}
					</DropdownMenu.Content>
				</DropdownMenu>
			</div>

			<div className="shrink-0 border-b border-aether-line bg-aether-base px-3 sm:px-4">
				<Tabs
					variant="underline"
					size="sm"
					tabs={[
						{ value: "posts", label: "Posts" },
						{ value: "files", label: "Files" },
					]}
					value={channelTab}
					onValueChange={handleTabChange}
				/>
			</div>

			{channelTab === "posts" ? (
				<MeetChannelFeed
					channelId={channelId}
					canModerate={canManage}
					currentUserId={user?.id ?? null}
					currentUser={currentUser}
				/>
			) : (
				<div className="flex min-h-0 flex-1 items-center justify-center p-6">
					<Empty
						size="base"
						className="max-w-md"
						icon={
							<FolderIcon
								className="size-10 text-aether-subtle"
								aria-hidden="true"
							/>
						}
						title="Files"
						description="Aether Drive is not connected yet. Channel files will appear here once the integration is available."
					/>
				</div>
			)}

			<Dialog.Root open={editOpen} onOpenChange={setEditOpen}>
				<Dialog className="w-full max-w-md p-5">
					<form onSubmit={saveChannel} className="flex flex-col gap-4">
						<div className="flex items-center justify-between gap-2">
							<Dialog.Title className="text-base font-semibold text-aether-default">
								Edit channel
							</Dialog.Title>
							<Dialog.Close
								render={(props) => (
									<Button {...props} variant="ghost" size="xs">
										Close
									</Button>
								)}
							/>
						</div>
						<Input
							label="Channel name"
							value={name}
							onChange={(event) => setName(event.target.value)}
							maxLength={60}
							autoFocus
						/>
						<Textarea
							label="Description"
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
								onClick={() => setEditOpen(false)}
							>
								Cancel
							</Button>
							<Button
								type="submit"
								variant="primary"
								size="sm"
								className="w-auto"
								loading={updateMutation.isPending}
								disabled={!name.trim() || updateMutation.isPending}
							>
								Save
							</Button>
						</div>
					</form>
				</Dialog>
			</Dialog.Root>

			<MeetConfirmDialog
				open={deleteOpen}
				onOpenChange={setDeleteOpen}
				title="Delete channel?"
				description={`This permanently deletes #${channel.name} and its posts, replies and reactions.`}
				confirmLabel="Delete channel"
				loading={deleteMutation.isPending}
				destructive
				onConfirm={() => deleteMutation.mutate({ channelId })}
			/>
		</div>
	);
}
