import {
	Banner,
	Button,
	Empty,
	Input,
	Loader,
	Switch,
	Text,
	Textarea,
} from "@aether-meet/react";
import {
	ArrowLeftIcon,
	GearSixIcon,
	TrashIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import { useRouter } from "next/router";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";

/** Team settings: edit team information and delete the team (owner only). */
export function MeetTeamSettings({ teamId }: { teamId: string }) {
	const router = useRouter();
	const utils = api.useUtils();
	const teamQuery = api.team.get.useQuery(
		{ teamId },
		{ enabled: Boolean(teamId), refetchInterval: 10000, retry: false },
	);

	const [name, setName] = React.useState("");
	const [description, setDescription] = React.useState("");
	const [avatar, setAvatar] = React.useState("");
	const [listed, setListed] = React.useState(true);
	const initializedFor = React.useRef<string | null>(null);

	React.useEffect(() => {
		const data = teamQuery.data;
		if (!data || initializedFor.current === data.team.id) return;
		initializedFor.current = data.team.id;
		setName(data.team.name);
		setDescription(data.team.description);
		setAvatar(data.team.avatar ?? "");
		setListed(data.team.visibility === "organization");
	}, [teamQuery.data]);

	const updateMutation = api.team.update.useMutation({
		onSuccess: async () => {
			await Promise.all([
				utils.team.get.invalidate({ teamId }),
				utils.team.list.invalidate(),
				utils.team.discover.invalidate(),
			]);
			toast.success("Team settings saved.");
		},
		onError: (error) =>
			toast.error(error.message || "Could not save team settings."),
	});
	const deleteMutation = api.team.delete.useMutation({
		onSuccess: async () => {
			await Promise.all([
				utils.team.list.invalidate(),
				utils.team.discover.invalidate(),
			]);
			toast.success("Team deleted.");
			void router.push("/meet/teams");
		},
		onError: (error) =>
			toast.error(error.message || "Could not delete the team."),
	});

	if (teamQuery.isLoading) {
		return (
			<div
				className="flex h-full flex-1 items-center justify-center gap-2"
				role="status"
				aria-live="polite"
			>
				<Loader size={16} />
				<Text variant="secondary" size="sm" as="span">
					Loading team settings
				</Text>
			</div>
		);
	}

	if (teamQuery.isError || !teamQuery.data) {
		return (
			<div className="flex h-full flex-1 flex-col">
				<div className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-4">
					<Text variant="heading" as="h1" DANGEROUS_className="text-sm font-semibold">
						Team settings
					</Text>
				</div>
				<div className="flex min-h-0 flex-1 items-center justify-center p-6">
					<div className="w-full max-w-md">
						<Banner
							variant="error"
							size="sm"
							icon={<WarningCircleIcon className="size-4" />}
							description={
								teamQuery.error?.message || "Could not load team settings."
							}
						/>
						<div className="mt-2 flex gap-2">
							<Button
								variant="secondary"
								size="sm"
								className="w-auto"
								onClick={() => void teamQuery.refetch()}
							>
								Retry
							</Button>
							<Button
								variant="ghost"
								size="sm"
								icon={ArrowLeftIcon}
								className="w-auto"
								onClick={() => void router.push("/meet/teams")}
							>
								Back to Teams
							</Button>
						</div>
					</div>
				</div>
			</div>
		);
	}

	const { team, role } = teamQuery.data;
	const canManage = role === "owner" || role === "co-owner";
	const isOwner = role === "owner";

	if (!canManage) {
		return (
			<div className="flex h-full flex-1 flex-col">
				<div className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-4">
					<Text variant="heading" as="h1" DANGEROUS_className="text-sm font-semibold">
						Team settings
					</Text>
				</div>
				<div className="flex min-h-0 flex-1 items-center justify-center p-6">
					<Empty
						size="base"
						className="max-w-md"
						icon={
							<GearSixIcon
								className="size-10 text-aether-subtle"
								aria-hidden="true"
							/>
						}
						title="Team settings"
						description="Only team owners and co-owners can change these settings."
						contents={
							<Button
								variant="secondary"
								size="sm"
								icon={ArrowLeftIcon}
								className="w-auto"
								onClick={() => void router.push(`/meet/teams/${teamId}`)}
							>
								Back to team
							</Button>
						}
					/>
				</div>
			</div>
		);
	}

	const handleSubmit = (event: React.FormEvent) => {
		event.preventDefault();
		if (!name.trim() || updateMutation.isPending) return;
		updateMutation.mutate({
			teamId,
			name: name.trim(),
			description: description.trim(),
			avatar: avatar.trim() || null,
			visibility: listed ? "organization" : "private",
		});
	};

	return (
		<div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
			<div className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-3 sm:px-4">
				<Button
					variant="ghost"
					shape="square"
					size="sm"
					icon={ArrowLeftIcon}
					aria-label="Back to team"
					onClick={() => void router.push(`/meet/teams/${teamId}`)}
				/>
				<Text
					variant="heading"
					as="h1"
					DANGEROUS_className="min-w-0 truncate text-sm font-semibold"
				>
					Team settings · {team.name}
				</Text>
			</div>

			<div className="min-h-0 flex-1 overflow-y-auto">
				<form
					onSubmit={handleSubmit}
					className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-5 sm:px-6"
				>
					<section className="flex flex-col gap-3 rounded-lg border border-aether-line bg-aether-base p-4">
						<Text variant="heading" as="h2" DANGEROUS_className="text-base font-semibold">
							General
						</Text>
						<Input
							label="Team name"
							value={name}
							onChange={(event) => setName(event.target.value)}
							maxLength={100}
						/>
						<Textarea
							label="Description"
							value={description}
							onChange={(event) => setDescription(event.target.value)}
							autoResize
							minRows={2}
							maxRows={6}
							maxLength={1000}
						/>
						<Input
							label="Avatar URL"
							placeholder="https://..."
							value={avatar}
							onChange={(event) => setAvatar(event.target.value)}
							description="Optional image link. Leave empty to use the team initials."
							maxLength={2048}
						/>
						<Switch
							label="List this team in Discover"
							checked={listed}
							onCheckedChange={setListed}
						/>
						<p className="text-xs text-aether-subtle">
							Private teams are hidden from Discover. Joining always requires an
							invitation.
						</p>
						<div className="flex justify-end">
							<Button
								type="submit"
								variant="primary"
								size="sm"
								className="w-auto"
								loading={updateMutation.isPending}
								disabled={!name.trim() || updateMutation.isPending}
							>
								Save changes
							</Button>
						</div>
					</section>
				</form>

				{isOwner && (
					<section
						aria-labelledby="team-danger-heading"
						className="mx-auto mt-2 mb-8 flex w-full max-w-2xl flex-col gap-2 rounded-lg border border-aether-danger/40 bg-aether-base p-4 sm:px-4"
					>
						<Text
							variant="heading"
							as="h2"
							id="team-danger-heading"
							DANGEROUS_className="text-base font-semibold"
						>
							Danger zone
						</Text>
						<p className="text-xs text-aether-subtle">
							Deleting the team removes its channels, posts, replies, reactions,
							members and pending invitations. This cannot be undone.
						</p>
						<div>
							<Button
								variant="destructive"
								size="sm"
								icon={TrashIcon}
								className="w-auto"
								loading={deleteMutation.isPending}
								onClick={() => deleteMutation.mutate({ teamId })}
							>
								Delete team
							</Button>
						</div>
					</section>
				)}
			</div>
		</div>
	);
}
