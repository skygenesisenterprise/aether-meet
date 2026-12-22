import {
	Banner,
	Button,
	Dialog,
	DropdownMenu,
	Input,
	Loader,
	Select,
	Text,
} from "@aether-meet/react";
import {
	CaretDownIcon,
	DotsThreeIcon,
	EnvelopeSimpleIcon,
	TrashIcon,
	UserPlusIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import { MeetAvatar } from "./meet-avatar";

const ROLE_LABEL: Record<string, string> = {
	owner: "Owner",
	"co-owner": "Co-owner",
	member: "Member",
	guest: "Guest",
};

const formatDate = (value: Date | string) =>
	new Intl.DateTimeFormat("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	}).format(new Date(value));

/**
 * Members tab: real membership list, role management, removal, adding an
 * existing organization member and email invitations with accept/cancel.
 */
export function MeetTeamMembers({
	teamId,
	myRole,
	currentUserId,
}: {
	teamId: string;
	myRole: string;
	currentUserId: string | null;
}) {
	const utils = api.useUtils();
	const isOwner = myRole === "owner";
	const canManage = myRole === "owner" || myRole === "co-owner";

	const [addOpen, setAddOpen] = React.useState(false);
	const [inviteOpen, setInviteOpen] = React.useState(false);
	const [inviteEmail, setInviteEmail] = React.useState("");
	const [inviteRole, setInviteRole] = React.useState("member");

	const membersQuery = api.team.members.useQuery(
		{ teamId },
		{ refetchInterval: 6000, retry: false },
	);
	const invitationsQuery = api.team.invitations.useQuery(
		{ teamId },
		{ enabled: canManage, refetchInterval: 10000, retry: false },
	);
	const availableQuery = api.team.availablePeople.useQuery(
		{ teamId },
		{ enabled: canManage && addOpen, retry: false },
	);

	const invalidateAll = async () => {
		await Promise.all([
			utils.team.members.invalidate({ teamId }),
			utils.team.invitations.invalidate({ teamId }),
			utils.team.availablePeople.invalidate({ teamId }),
			utils.team.list.invalidate(),
			utils.team.get.invalidate({ teamId }),
		]);
	};

	const updateRoleMutation = api.team.updateMemberRole.useMutation({
		onSuccess: async () => {
			await invalidateAll();
			toast.success("Role updated.");
		},
		onError: (error) =>
			toast.error(error.message || "Could not update the role."),
	});
	const removeMutation = api.team.removeMember.useMutation({
		onSuccess: async () => {
			await invalidateAll();
			toast.success("Member removed.");
		},
		onError: (error) =>
			toast.error(error.message || "Could not remove the member."),
	});
	const addMutation = api.team.addMember.useMutation({
		onSuccess: async () => {
			await invalidateAll();
			toast.success("Member added.");
		},
		onError: (error) =>
			toast.error(error.message || "Could not add the member."),
	});
	const inviteMutation = api.team.createInvitation.useMutation({
		onSuccess: async () => {
			setInviteEmail("");
			setInviteRole("member");
			setInviteOpen(false);
			await invalidateAll();
			toast.success("Invitation created.");
		},
		onError: (error) =>
			toast.error(error.message || "Could not create the invitation."),
	});
	const cancelMutation = api.team.cancelInvitation.useMutation({
		onSuccess: async () => {
			await invalidateAll();
			toast.success("Invitation cancelled.");
		},
		onError: (error) =>
			toast.error(error.message || "Could not cancel the invitation."),
	});

	const members = membersQuery.data ?? [];
	const invitations = invitationsQuery.data ?? [];
	const availablePeople = availableQuery.data ?? [];

	const handleInvite = (event: React.FormEvent) => {
		event.preventDefault();
		if (!inviteEmail.trim() || inviteMutation.isPending) return;
		inviteMutation.mutate({
			teamId,
			email: inviteEmail.trim(),
			role: inviteRole as "member" | "co-owner",
		});
	};

	return (
		<div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-4 sm:px-6">
			<section aria-labelledby="team-members-heading">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<Text
						variant="heading"
						as="h2"
						id="team-members-heading"
						DANGEROUS_className="text-base font-semibold"
					>
						Members{membersQuery.data ? ` (${members.length})` : ""}
					</Text>
					{canManage && (
						<div className="flex flex-wrap items-center gap-1.5">
							<Button
								variant="secondary"
								size="sm"
								icon={EnvelopeSimpleIcon}
								className="w-auto"
								onClick={() => setInviteOpen((value) => !value)}
							>
								Invite by email
							</Button>
							<Button
								variant="primary"
								size="sm"
								icon={UserPlusIcon}
								className="w-auto"
								onClick={() => setAddOpen(true)}
							>
								Add member
							</Button>
						</div>
					)}
				</div>

				{inviteOpen && canManage && (
					<form
						onSubmit={handleInvite}
						className="mt-3 flex flex-col gap-2 rounded-lg border border-aether-line bg-aether-base p-3 sm:flex-row sm:items-end"
					>
						<div className="min-w-0 flex-1">
							<Input
								label="Email"
								type="email"
								placeholder="name@example.com"
								value={inviteEmail}
								onChange={(event) => setInviteEmail(event.target.value)}
								description="The user must already be a member of this organization."
							/>
						</div>
						<div className="w-full sm:w-40">
							<Select
								label="Role"
								value={inviteRole}
								onValueChange={(value) => setInviteRole(String(value))}
							>
								<Select.Option value="member">Member</Select.Option>
								{isOwner && (
									<Select.Option value="co-owner">Co-owner</Select.Option>
								)}
							</Select>
						</div>
						<Button
							type="submit"
							variant="primary"
							size="sm"
							className="w-auto"
							loading={inviteMutation.isPending}
							disabled={!inviteEmail.trim() || inviteMutation.isPending}
						>
							Send invitation
						</Button>
					</form>
				)}

				{canManage && invitations.length > 0 && (
					<div className="mt-4">
						<Text size="xs" bold as="h3" DANGEROUS_className="mb-1.5">
							Pending invitations
						</Text>
						<ul className="flex flex-col divide-y divide-aether-hairline rounded-lg border border-aether-line bg-aether-base">
							{invitations.map((invitation) => (
								<li
									key={invitation.id}
									className="flex flex-wrap items-center gap-2 px-3 py-2"
								>
									<div className="min-w-0 flex-1">
										<p className="truncate text-sm text-aether-default">
											{invitation.email}
										</p>
										<p className="text-xs text-aether-subtle">
											{ROLE_LABEL[invitation.role] ?? invitation.role} · expires{" "}
											{formatDate(invitation.expiresAt)}
										</p>
									</div>
									<Button
										variant="ghost"
										size="xs"
										icon={TrashIcon}
										className="w-auto"
										loading={
											cancelMutation.isPending &&
											cancelMutation.variables?.invitationId === invitation.id
										}
										onClick={() =>
											cancelMutation.mutate({ invitationId: invitation.id })
										}
									>
										Cancel
									</Button>
								</li>
							))}
						</ul>
					</div>
				)}

				{membersQuery.isLoading && (
					<div
						className="mt-4 flex items-center gap-2 py-4"
						role="status"
						aria-live="polite"
					>
						<Loader size={14} />
						<Text variant="secondary" size="sm" as="span">
							Loading members
						</Text>
					</div>
				)}
				{!membersQuery.isLoading && membersQuery.isError && (
					<div className="mt-4">
						<Banner
							variant="error"
							size="sm"
							icon={<WarningCircleIcon className="size-4" />}
							description="Could not load team members."
						/>
						<Button
							variant="secondary"
							size="sm"
							className="mt-2 w-auto"
							onClick={() => void membersQuery.refetch()}
						>
							Retry
						</Button>
					</div>
				)}

				{!membersQuery.isLoading && !membersQuery.isError && (
					<ul className="mt-3 flex flex-col divide-y divide-aether-hairline rounded-lg border border-aether-line bg-aether-base">
						{members.map((member) => {
							const isSelf = member.userId === currentUserId;
							const canRemove =
								canManage &&
								!isSelf &&
								(isOwner ||
									(member.role !== "owner" && member.role !== "co-owner"));
							const canChangeRole =
								canManage &&
								(isOwner
									? true
									: member.role === "member" || member.role === "guest");
							return (
								<li
									key={member.userId}
									className="flex flex-wrap items-center gap-3 px-3 py-2.5"
								>
									<MeetAvatar
										name={member.person.name}
										image={member.person.image}
										size="sm"
									/>
									<div className="min-w-0 flex-1">
										<p className="truncate text-sm font-medium text-aether-default">
											{member.person.name}
											{isSelf && (
												<span className="ml-1 text-xs font-normal text-aether-subtle">
													(you)
												</span>
											)}
										</p>
										<p className="truncate text-xs text-aether-subtle">
											{member.person.email}
										</p>
									</div>
									<span className="rounded-full border border-aether-line px-2 py-0.5 text-[11px] font-medium text-aether-subtle">
										{ROLE_LABEL[member.role] ?? member.role}
									</span>
									{(canRemove || canChangeRole) && (
										<DropdownMenu>
											<DropdownMenu.Trigger>
												<Button
													variant="ghost"
													shape="square"
													size="xs"
													icon={DotsThreeIcon}
													aria-label={`Actions for ${member.person.name}`}
												/>
											</DropdownMenu.Trigger>
											<DropdownMenu.Content align="end" className="w-48">
												{canChangeRole && isOwner && (
													<>
														<DropdownMenu.Item
															disabled={member.role === "owner"}
															onClick={() =>
																updateRoleMutation.mutate({
																	teamId,
																	userId: member.userId,
																	role: "owner",
																})
															}
														>
															Make owner
														</DropdownMenu.Item>
														<DropdownMenu.Item
															disabled={member.role === "co-owner"}
															onClick={() =>
																updateRoleMutation.mutate({
																	teamId,
																	userId: member.userId,
																	role: "co-owner",
																})
															}
														>
															Make co-owner
														</DropdownMenu.Item>
														<DropdownMenu.Item
															disabled={member.role === "member"}
															onClick={() =>
																updateRoleMutation.mutate({
																	teamId,
																	userId: member.userId,
																	role: "member",
																})
															}
														>
															Make member
														</DropdownMenu.Item>
													</>
												)}
												{canRemove && (
													<>
														{canChangeRole && isOwner && (
															<DropdownMenu.Separator />
														)}
														<DropdownMenu.Item
															icon={TrashIcon}
															variant="danger"
															onClick={() =>
																removeMutation.mutate({
																	teamId,
																	userId: member.userId,
																})
															}
														>
															Remove from team
														</DropdownMenu.Item>
													</>
												)}
											</DropdownMenu.Content>
										</DropdownMenu>
									)}
								</li>
							);
						})}
					</ul>
				)}
			</section>

			<Dialog.Root open={addOpen} onOpenChange={setAddOpen}>
				<Dialog className="w-full max-w-md p-5">
					<div className="flex flex-col gap-3">
						<div className="flex items-center justify-between gap-2">
							<Dialog.Title className="text-base font-semibold text-aether-default">
								Add a member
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
							People from this organization who are not in the team yet.
						</Dialog.Description>
						{availableQuery.isLoading && (
							<div className="flex items-center gap-2 py-3">
								<Loader size={14} />
								<Text variant="secondary" size="sm" as="span">
									Loading people
								</Text>
							</div>
						)}
						{availableQuery.isError && (
							<Banner
								variant="error"
								size="sm"
								icon={<WarningCircleIcon className="size-4" />}
								description="Could not load organization members."
							/>
						)}
						{!availableQuery.isLoading &&
							!availableQuery.isError &&
							availablePeople.length === 0 && (
								<Text variant="secondary" size="sm" as="p">
									Everyone in this organization is already in the team.
								</Text>
							)}
						{availablePeople.length > 0 && (
							<ul className="flex max-h-72 flex-col gap-1 overflow-y-auto rounded-lg border border-aether-line p-1">
								{availablePeople.map((person) => (
									<li
										key={person.id}
										className="flex items-center gap-2 rounded-md px-2 py-1.5"
									>
										<MeetAvatar
											name={person.name}
											image={person.image}
											size="sm"
										/>
										<div className="min-w-0 flex-1">
											<p className="truncate text-sm text-aether-default">
												{person.name}
											</p>
											<p className="truncate text-xs text-aether-subtle">
												{person.email}
											</p>
										</div>
										<Button
											variant="secondary"
											size="xs"
											className="w-auto"
											loading={
												addMutation.isPending &&
												addMutation.variables?.userId === person.id
											}
											onClick={() =>
												addMutation.mutate({
													teamId,
													userId: person.id,
													role: "member",
												})
											}
										>
											Add
										</Button>
									</li>
								))}
							</ul>
						)}
					</div>
				</Dialog>
			</Dialog.Root>
		</div>
	);
}
