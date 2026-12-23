import {
  Badge,
  Button,
  Empty,
  Input,
  Switch,
  Table,
  Text,
} from "@aether-meet/react";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";
import { api } from "@/utils/api";
import {
  MEET_APP_CATEGORIES,
  MEET_APPS,
  resolveAppNavigation,
} from "./meet-app-registry";
import {
  AdminCard,
  AdminError,
  AdminLoading,
  AdminPageHeader,
  AdminPlannedSection,
  AdminStatCard,
  AdminTable,
} from "./meet-admin-ui";
import {
  findAdminGroupForItem,
  type AdminNavItem,
} from "./meet-admin-navigation";
import { MeetAvatar } from "./meet-avatar";

type ResolvedPermissions = {
  auditLog?: { read?: boolean };
  api?: { read?: boolean };
  member?: {
    read?: boolean;
    create?: boolean;
    update?: boolean;
    delete?: boolean;
  };
  [key: string]: unknown;
};

function displayName(person: {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}) {
  const full = `${person.firstName ?? ""} ${person.lastName ?? ""}`.trim();
  return full || person.email || "Unknown user";
}

function formatDateTime(
  value: Date | string | number | null | undefined,
): string {
  if (value === null || value === undefined) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function DashboardSection({
  canAdmin,
  activeOrganizationId,
  permissions,
}: {
  canAdmin: boolean;
  activeOrganizationId: string | null;
  permissions: ResolvedPermissions | undefined;
}) {
  const membersQuery = api.user.all.useQuery(undefined, {
    enabled: canAdmin && Boolean(activeOrganizationId),
    retry: false,
  });
  const teamsQuery = api.team.list.useQuery(undefined, {
    enabled: Boolean(activeOrganizationId),
    retry: false,
  });
  const conversationsQuery = api.conversation.list.useQuery(undefined, {
    enabled: Boolean(activeOrganizationId),
    retry: false,
  });
  const healthQuery = api.settings.health.useQuery(undefined, {
    refetchInterval: 30000,
    retry: false,
  });
  const canReadAudit = Boolean(permissions?.auditLog?.read);
  const auditQuery = api.auditLog.all.useQuery(
    { limit: 8 },
    { enabled: canReadAudit, retry: false },
  );

  const members = membersQuery.data ?? [];
  const teams = teamsQuery.data ?? [];
  const channels = teams.reduce((sum, team) => sum + team.channels.length, 0);
  const conversations = conversationsQuery.data ?? [];
  const enabledAccounts = members.filter((member) => !member.user.banned).length;
  const healthOk =
    healthQuery.isSuccess && healthQuery.data?.status === "ok";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-4 sm:p-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <AdminStatCard
          label="Total users"
          value={members.length}
          caption="Members of the active organization"
          loading={membersQuery.isLoading}
        />
        <AdminStatCard
          label="Active users"
          value={enabledAccounts}
          caption="Accounts that are not disabled"
          loading={membersQuery.isLoading}
        />
        <AdminStatCard
          label="Teams and channels"
          value={`${teams.length} / ${channels}`}
          caption="Teams you belong to and their channels"
          loading={teamsQuery.isLoading}
        />
        <AdminStatCard
          label="Conversations"
          value={conversations.length}
          caption="Conversations visible to your account"
          loading={conversationsQuery.isLoading}
        />
        <AdminStatCard
          label="Service health"
          value={
            healthQuery.isLoading
              ? "…"
              : healthQuery.isError
                ? "Unavailable"
                : healthOk
                  ? "Healthy"
                  : "Degraded"
          }
          tone={healthOk ? "success" : "warning"}
          caption="Live backend health check"
        />
        <AdminStatCard
          label="Security alerts"
          value="—"
          caption="No security alert feed is connected yet"
        />
      </div>

      {(membersQuery.isError || teamsQuery.isError) && (
        <AdminError message="Some dashboard data could not be loaded with your permissions." />
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <AdminCard
          title="Recent administrative events"
          description={
            canReadAudit
              ? "Latest entries in the organization audit log."
              : "Audit log access is required to show administrative events."
          }
          actions={
            canReadAudit ? (
              <Link
                href="/meet/settings/admin/audit-logs"
                className="rounded text-xs font-medium text-aether-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-aether-brand"
              >
                View all
              </Link>
            ) : null
          }
        >
          {!canReadAudit && (
            <p className="text-xs leading-5 text-aether-subtle">
              Your role does not grant the auditLog.read permission.
            </p>
          )}
          {canReadAudit && auditQuery.isLoading && (
            <AdminLoading label="Loading events" />
          )}
          {canReadAudit && auditQuery.isError && (
            <AdminError
              message="Could not load audit events."
              onRetry={() => void auditQuery.refetch()}
            />
          )}
          {canReadAudit &&
            !auditQuery.isLoading &&
            !auditQuery.isError &&
            (auditQuery.data?.logs.length ?? 0) === 0 && (
              <p className="text-xs leading-5 text-aether-subtle">
                No administrative event has been recorded yet.
              </p>
            )}
          {canReadAudit &&
            !auditQuery.isLoading &&
            !auditQuery.isError &&
            (auditQuery.data?.logs.length ?? 0) > 0 && (
              <ul className="flex flex-col gap-1.5">
                {auditQuery.data?.logs.map((log) => (
                  <li
                    key={log.id}
                    className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-md border border-aether-hairline px-2.5 py-1.5"
                  >
                    <span className="min-w-0 text-xs text-aether-default">
                      <span className="font-medium">{log.userEmail}</span>{" "}
                      {log.action} {log.resourceType}
                      {log.resourceName ? ` · ${log.resourceName}` : ""}
                    </span>
                    <span className="text-[11px] whitespace-nowrap text-aether-subtle">
                      {formatDateTime(log.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
        </AdminCard>

        <AdminCard
          title="Metrics not yet tracked"
          description="These overview items need backend contracts that do not exist yet."
        >
          <ul className="flex flex-col gap-2 text-xs leading-5 text-aether-subtle">
            <li>
              <span className="font-medium text-aether-default">
                Meeting activity
              </span>{" "}
              — no organization-level meeting analytics endpoint.
            </li>
            <li>
              <span className="font-medium text-aether-default">
                Application usage
              </span>{" "}
              — app availability is real, but usage metering is not stored.
            </li>
            <li>
              <span className="font-medium text-aether-default">
                Active users over time
              </span>{" "}
              — last activity is not tracked per member.
            </li>
          </ul>
        </AdminCard>
      </div>
    </div>
  );
}

function OrganizationGeneralSection({
  activeOrganizationId,
  currentRole,
}: {
  activeOrganizationId: string;
  currentRole: string | null;
}) {
  const utils = api.useUtils();
  const orgQuery = api.organization.one.useQuery(
    { organizationId: activeOrganizationId },
    { retry: false },
  );
  const [name, setName] = React.useState("");
  const [logo, setLogo] = React.useState("");

  React.useEffect(() => {
    if (!orgQuery.data) return;
    setName(orgQuery.data.name ?? "");
    setLogo(orgQuery.data.logo ?? "");
  }, [orgQuery.data]);

  const updateMutation = api.organization.update.useMutation({
    onSuccess: async () => {
      toast.success("Organization updated.");
      await utils.organization.one.invalidate({ organizationId: activeOrganizationId });
      await utils.organization.all.invalidate();
      await utils.organization.active.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Could not update the organization.");
    },
  });

  const canEdit = currentRole === "owner";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-4 sm:p-6">
      {orgQuery.isLoading && <AdminLoading label="Loading organization" />}
      {orgQuery.isError && (
        <AdminError
          message="Could not load this organization."
          onRetry={() => void orgQuery.refetch()}
        />
      )}
      {orgQuery.data && (
        <AdminCard
          title="Organization details"
          description={
            canEdit
              ? "Changes are saved to the active organization."
              : "Only the organization owner can update these details."
          }
        >
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const trimmed = name.trim();
              if (!trimmed) return;
              updateMutation.mutate({
                organizationId: activeOrganizationId,
                name: trimmed,
                logo: logo.trim() || undefined,
              });
            }}
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-org-name"
                className="text-xs font-medium text-aether-default"
              >
                Organization name
              </label>
              <Input
                id="admin-org-name"
                aria-label="Organization name"
                size="sm"
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={!canEdit || updateMutation.isPending}
                className="w-full"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-org-logo"
                className="text-xs font-medium text-aether-default"
              >
                Logo URL
              </label>
              <Input
                id="admin-org-logo"
                aria-label="Logo URL"
                size="sm"
                placeholder="https://"
                value={logo}
                onChange={(event) => setLogo(event.target.value)}
                disabled={!canEdit || updateMutation.isPending}
                className="w-full"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-aether-hairline pt-3">
              <span className="text-[11px] text-aether-subtle">
                Organization ID: {activeOrganizationId}
              </span>
              {canEdit && (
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
              )}
            </div>
          </form>
        </AdminCard>
      )}
    </div>
  );
}

function OrganizationPoliciesSection() {
  const utils = api.useUtils();
  const navQuery = api.navigation.get.useQuery(undefined, { retry: false });
  const mutation = api.navigation.setOrgPolicy.useMutation({
    onSuccess: async () => {
      toast.success("Organization app policy updated.");
      await utils.navigation.get.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Could not update the app policy.");
    },
  });

  const prefs = navQuery.data?.preferences ?? {
    order: [],
    pinned: [],
    hidden: [],
  };
  const resolved = resolveAppNavigation(prefs, navQuery.data?.policies ?? []);
  const canManage = Boolean(navQuery.data?.canManage);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 sm:p-6">
      {navQuery.isLoading && <AdminLoading label="Loading policies" />}
      {navQuery.isError && (
        <AdminError
          message="Could not load organization policies."
          onRetry={() => void navQuery.refetch()}
        />
      )}
      {!navQuery.isLoading && !navQuery.isError && !canManage && (
        <p className="rounded-md border border-aether-hairline bg-aether-recessed px-3 py-2 text-xs text-aether-subtle">
          Only organization owners and administrators can change application
          policies. You can review the current state below.
        </p>
      )}
      {!navQuery.isLoading && !navQuery.isError && (
        <AdminCard
          title="Application availability"
          description="Organization policy overrides personal navigation preferences."
        >
          <ul className="flex flex-col divide-y divide-aether-hairline">
            {MEET_APPS.filter((app) => app.id !== "settings").map((app) => {
              const Icon = app.icon;
              const forced = resolved.forced.has(app.id);
              const disabled = resolved.disabledByOrg.has(app.id);
              const enabled = !disabled;
              return (
                <li
                  key={app.id}
                  className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-aether-brand-subtle text-aether-brand">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-medium text-aether-default">
                        {app.name}
                      </span>
                      {forced ? (
                        <Badge>Required</Badge>
                      ) : disabled ? (
                        <Badge variant="error">Disabled</Badge>
                      ) : (
                        <Badge variant="success">Enabled</Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs leading-5 text-aether-subtle">
                      {app.description}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-2">
                      <Switch
                        size="sm"
                        aria-label={`Enable ${app.name}`}
                        checked={enabled}
                        disabled={forced || mutation.isPending}
                        onCheckedChange={(checked) =>
                          mutation.mutate({
                            appId: app.id,
                            enabled: checked,
                            forced: false,
                          })
                        }
                      />
                      {forced ? (
                        <Button
                          variant="secondary"
                          size="xs"
                          className="w-auto"
                          disabled={mutation.isPending}
                          onClick={() =>
                            mutation.mutate({
                              appId: app.id,
                              forced: false,
                              enabled: true,
                            })
                          }
                        >
                          Stop requiring
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          size="xs"
                          className="w-auto"
                          disabled={!enabled || mutation.isPending}
                          onClick={() =>
                            mutation.mutate({
                              appId: app.id,
                              forced: true,
                              enabled: true,
                            })
                          }
                        >
                          Require
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </AdminCard>
      )}
    </div>
  );
}

function UsersSection({
  currentRole,
  currentUserId,
}: {
  currentRole: string | null;
  currentUserId: string | null;
}) {
  const utils = api.useUtils();
  const membersQuery = api.user.all.useQuery(undefined, { retry: false });
  const roleMutation = api.organization.updateMemberRole.useMutation({
    onSuccess: async () => {
      toast.success("Member role updated.");
      await utils.user.all.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Could not update the member role.");
    },
  });

  const members = membersQuery.data ?? [];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 sm:p-6">
      {membersQuery.isLoading && <AdminLoading label="Loading members" />}
      {membersQuery.isError && (
        <AdminError
          message="Could not load organization members."
          onRetry={() => void membersQuery.refetch()}
        />
      )}
      {!membersQuery.isLoading && !membersQuery.isError && (
        <AdminCard
          title="Organization members"
          description={`${members.length} member${members.length === 1 ? "" : "s"} in the active organization.`}
        >
          {members.length === 0 ? (
            <Empty
              size="sm"
              title="No members"
              description="This organization has no member yet."
            />
          ) : (
            <AdminTable columns={["Member", "Email", "Role", "MFA", "Status"]}>
              {members.map((member) => {
                const canChangeRole =
                  member.role !== "owner" &&
                  member.userId !== currentUserId &&
                  (currentRole === "owner" ||
                    (currentRole === "admin" && member.role !== "admin"));
                return (
                  <Table.Row key={member.id}>
                    <Table.Cell>
                      <span className="flex min-w-0 items-center gap-2">
                        <MeetAvatar
                          name={displayName(member.user)}
                          image={member.user.image ?? null}
                          size="xs"
                        />
                        <span className="truncate text-sm text-aether-default">
                          {displayName(member.user)}
                        </span>
                      </span>
                    </Table.Cell>
                    <Table.Cell className="text-xs text-aether-subtle">
                      {member.user.email}
                    </Table.Cell>
                    <Table.Cell>
                      {canChangeRole ? (
                        <select
                          aria-label={`Role for ${displayName(member.user)}`}
                          value={member.role ?? "member"}
                          disabled={roleMutation.isPending}
                          onChange={(event) =>
                            roleMutation.mutate({
                              memberId: member.id,
                              role: event.target.value,
                            })
                          }
                          className="h-7 rounded-md border border-aether-line bg-aether-base px-1.5 text-xs text-aether-default outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
                        >
                          <option value="member">Member</option>
                          <option value="admin">Administrator</option>
                        </select>
                      ) : (
                        <Badge variant="outline">{member.role ?? "member"}</Badge>
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      {member.user.twoFactorEnabled ? (
                        <Badge variant="success">Enabled</Badge>
                      ) : (
                        <span className="text-xs text-aether-subtle">Off</span>
                      )}
                    </Table.Cell>
                    <Table.Cell>
                      {member.user.banned ? (
                        <Badge variant="error">Disabled</Badge>
                      ) : (
                        <Badge variant="success">Active</Badge>
                      )}
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </AdminTable>
          )}
        </AdminCard>
      )}
    </div>
  );
}

function RolesSection({
  permissions,
}: {
  permissions: ResolvedPermissions | undefined;
}) {
  const rolesQuery = api.customRole.all.useQuery(undefined, { retry: false });
  const enabledPermissions = React.useMemo(() => {
    if (!permissions) return [];
    const result: string[] = [];
    for (const [resource, actions] of Object.entries(permissions)) {
      if (resource === "auditLog" || resource === "api") {
        const record = actions as { read?: boolean } | undefined;
        if (record?.read) result.push(`${resource}:read`);
        continue;
      }
      if (actions && typeof actions === "object") {
        for (const [action, value] of Object.entries(
          actions as Record<string, unknown>,
        )) {
          if (value === true) result.push(`${resource}:${action}`);
        }
      }
    }
    return result;
  }, [permissions]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-4 sm:p-6">
      <AdminCard
        title="Built-in roles"
        description="Roles defined by the Aether Meet access control model."
      >
        <AdminTable columns={["Role", "Scope", "Description"]}>
          <Table.Row>
            <Table.Cell className="text-sm font-medium">Owner</Table.Cell>
            <Table.Cell className="text-xs">Organization</Table.Cell>
            <Table.Cell className="text-xs text-aether-subtle">
              Full access, including organization deletion and owner-only
              changes.
            </Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell className="text-sm font-medium">Administrator</Table.Cell>
            <Table.Cell className="text-xs">Organization</Table.Cell>
            <Table.Cell className="text-xs text-aether-subtle">
              Full access except organization deletion.
            </Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell className="text-sm font-medium">Member</Table.Cell>
            <Table.Cell className="text-xs">Organization</Table.Cell>
            <Table.Cell className="text-xs text-aether-subtle">
              Standard collaboration access. No administrative permissions by
              default.
            </Table.Cell>
          </Table.Row>
        </AdminTable>
      </AdminCard>

      <AdminCard
        title="Custom roles"
        description="Organization-scoped custom roles stored by the customRole API."
      >
        {rolesQuery.isLoading && <AdminLoading label="Loading custom roles" />}
        {rolesQuery.isError && (
          <AdminError
            message="Could not load custom roles."
            onRetry={() => void rolesQuery.refetch()}
          />
        )}
        {!rolesQuery.isLoading &&
          !rolesQuery.isError &&
          (rolesQuery.data?.length ?? 0) === 0 && (
            <p className="text-xs leading-5 text-aether-subtle">
              No custom role exists in this organization. Creating and editing
              custom roles from this screen is not implemented yet.
            </p>
          )}
        {!rolesQuery.isLoading &&
          !rolesQuery.isError &&
          (rolesQuery.data?.length ?? 0) > 0 && (
            <AdminTable columns={["Role", "Members", "Permissions", "Created"]}>
              {rolesQuery.data?.map((role) => (
                <Table.Row key={role.role}>
                  <Table.Cell className="text-sm font-medium">{role.role}</Table.Cell>
                  <Table.Cell className="text-xs tabular-nums">
                    {role.memberCount}
                  </Table.Cell>
                  <Table.Cell className="text-xs text-aether-subtle">
                    {Object.entries(role.permissions)
                      .map(
                        ([resource, actions]) =>
                          `${resource}: ${actions.join(", ")}`,
                      )
                      .join(" · ")}
                  </Table.Cell>
                  <Table.Cell className="text-xs whitespace-nowrap text-aether-subtle">
                    {formatDateTime(role.createdAt)}
                  </Table.Cell>
                </Table.Row>
              ))}
            </AdminTable>
          )}
      </AdminCard>

      <AdminCard
        title="Your resolved permissions"
        description="Permissions granted to your account in the active organization."
      >
        {enabledPermissions.length === 0 ? (
          <p className="text-xs text-aether-subtle">
            No management permission is enabled for your account.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {enabledPermissions.map((permission) => (
              <Badge key={permission} variant="outline">
                {permission}
              </Badge>
            ))}
          </div>
        )}
      </AdminCard>
    </div>
  );
}

function InvitationsSection({ canAdmin }: { canAdmin: boolean }) {
  const utils = api.useUtils();
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState("member");
  const invitationsQuery = api.organization.allInvitations.useQuery(undefined, {
    enabled: canAdmin,
    retry: false,
  });
  const inviteMutation = api.organization.inviteMember.useMutation({
    onSuccess: async () => {
      toast.success("Invitation sent.");
      setEmail("");
      await utils.organization.allInvitations.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Could not send the invitation.");
    },
  });
  const removeMutation = api.organization.removeInvitation.useMutation({
    onSuccess: async () => {
      toast.success("Invitation removed.");
      await utils.organization.allInvitations.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Could not remove the invitation.");
    },
  });

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-4 sm:p-6">
      {canAdmin && (
        <AdminCard
          title="Invite a member"
          description="The invitation is created server-side by the organization API."
        >
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const trimmed = email.trim();
              if (!trimmed) return;
              inviteMutation.mutate({ email: trimmed, role });
            }}
          >
            <div className="flex min-w-48 flex-1 flex-col gap-1.5">
              <label
                htmlFor="admin-invite-email"
                className="text-xs font-medium text-aether-default"
              >
                Email
              </label>
              <Input
                id="admin-invite-email"
                aria-label="Email"
                type="email"
                size="sm"
                placeholder="name@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-invite-role"
                className="text-xs font-medium text-aether-default"
              >
                Role
              </label>
              <select
                id="admin-invite-role"
                value={role}
                onChange={(event) => setRole(event.target.value)}
                className="h-8 rounded-md border border-aether-line bg-aether-base px-2 text-xs text-aether-default outline-none focus-visible:ring-2 focus-visible:ring-aether-brand"
              >
                <option value="member">Member</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="w-auto"
              loading={inviteMutation.isPending}
              disabled={!email.trim() || inviteMutation.isPending}
            >
              Send invitation
            </Button>
          </form>
        </AdminCard>
      )}

      <AdminCard
        title="Pending and past invitations"
        description="Invitations for the active organization."
      >
        {!canAdmin && (
          <p className="text-xs leading-5 text-aether-subtle">
            Invitation management requires the member.create permission.
          </p>
        )}
        {canAdmin && invitationsQuery.isLoading && (
          <AdminLoading label="Loading invitations" />
        )}
        {canAdmin && invitationsQuery.isError && (
          <AdminError
            message="Could not load invitations."
            onRetry={() => void invitationsQuery.refetch()}
          />
        )}
        {canAdmin &&
          !invitationsQuery.isLoading &&
          !invitationsQuery.isError &&
          (invitationsQuery.data?.length ?? 0) === 0 && (
            <p className="text-xs text-aether-subtle">No invitation yet.</p>
          )}
        {canAdmin &&
          !invitationsQuery.isLoading &&
          !invitationsQuery.isError &&
          (invitationsQuery.data?.length ?? 0) > 0 && (
            <AdminTable columns={["Email", "Role", "Status", "Expires", ""]}>
              {invitationsQuery.data?.map((invitation) => (
                <Table.Row key={invitation.id}>
                  <Table.Cell className="text-sm">{invitation.email}</Table.Cell>
                  <Table.Cell>
                    <Badge variant="outline">{invitation.role}</Badge>
                  </Table.Cell>
                  <Table.Cell className="text-xs">{invitation.status}</Table.Cell>
                  <Table.Cell className="text-xs whitespace-nowrap text-aether-subtle">
                    {formatDateTime(invitation.expiresAt)}
                  </Table.Cell>
                  <Table.Cell>
                    <Button
                      variant="secondary"
                      size="xs"
                      className="w-auto"
                      loading={removeMutation.isPending}
                      onClick={() =>
                        removeMutation.mutate({ invitationId: invitation.id })
                      }
                    >
                      Remove
                    </Button>
                  </Table.Cell>
                </Table.Row>
              ))}
            </AdminTable>
          )}
      </AdminCard>
    </div>
  );
}

function TeamsSection() {
  const teamsQuery = api.team.list.useQuery(undefined, { retry: false });
  const teams = teamsQuery.data ?? [];
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 sm:p-6">
      {teamsQuery.isLoading && <AdminLoading label="Loading teams" />}
      {teamsQuery.isError && (
        <AdminError
          message="Could not load teams."
          onRetry={() => void teamsQuery.refetch()}
        />
      )}
      {!teamsQuery.isLoading && !teamsQuery.isError && (
        <AdminCard
          title="Teams"
          description="Teams you belong to in the active organization."
        >
          {teams.length === 0 ? (
            <Empty
              size="sm"
              title="No teams"
              description="No team is visible to your account in this organization."
            />
          ) : (
            <AdminTable
              columns={["Team", "Visibility", "Your role", "Members", "Channels"]}
            >
              {teams.map((team) => (
                <Table.Row key={team.id}>
                  <Table.Cell>
                    <span className="text-sm font-medium text-aether-default">
                      {team.name}
                    </span>
                    {team.description && (
                      <span className="block max-w-md truncate text-xs text-aether-subtle">
                        {team.description}
                      </span>
                    )}
                  </Table.Cell>
                  <Table.Cell>
                    <Badge variant="outline">{team.visibility}</Badge>
                  </Table.Cell>
                  <Table.Cell className="text-xs">{team.role}</Table.Cell>
                  <Table.Cell className="text-xs tabular-nums">
                    {team.memberCount}
                  </Table.Cell>
                  <Table.Cell className="text-xs tabular-nums">
                    {team.channels.length}
                  </Table.Cell>
                </Table.Row>
              ))}
            </AdminTable>
          )}
        </AdminCard>
      )}
    </div>
  );
}

function ChannelsSection() {
  const teamsQuery = api.team.list.useQuery(undefined, { retry: false });
  const rows = React.useMemo(
    () =>
      (teamsQuery.data ?? []).flatMap((team) =>
        team.channels.map((channel) => ({
          ...channel,
          teamName: team.name,
        })),
      ),
    [teamsQuery.data],
  );
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 sm:p-6">
      {teamsQuery.isLoading && <AdminLoading label="Loading channels" />}
      {teamsQuery.isError && (
        <AdminError
          message="Could not load channels."
          onRetry={() => void teamsQuery.refetch()}
        />
      )}
      {!teamsQuery.isLoading && !teamsQuery.isError && (
        <AdminCard
          title="Channels"
          description="Channels in the teams you can access."
        >
          {rows.length === 0 ? (
            <Empty
              size="sm"
              title="No channels"
              description="No channel is visible to your account."
            />
          ) : (
            <AdminTable columns={["Channel", "Team", "Type", "Primary"]}>
              {rows.map((channel) => (
                <Table.Row key={channel.id}>
                  <Table.Cell className="text-sm">{channel.name}</Table.Cell>
                  <Table.Cell className="text-xs">{channel.teamName}</Table.Cell>
                  <Table.Cell>
                    <Badge variant="outline">{channel.type}</Badge>
                  </Table.Cell>
                  <Table.Cell>
                    {channel.isPrimary ? (
                      <Badge variant="success">Primary</Badge>
                    ) : (
                      <span className="text-xs text-aether-subtle">—</span>
                    )}
                  </Table.Cell>
                </Table.Row>
              ))}
            </AdminTable>
          )}
        </AdminCard>
      )}
    </div>
  );
}

function AppCatalogSection() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-4 sm:p-6">
      {MEET_APP_CATEGORIES.map((category) => {
        const apps = MEET_APPS.filter((app) => app.category === category.id);
        if (apps.length === 0) return null;
        return (
          <AdminCard
            key={category.id}
            title={category.label}
            description="Applications registered in the Aether Meet app registry."
          >
            <AdminTable columns={["Application", "Description", "Default rail"]}>
              {apps.map((app) => {
                const Icon = app.icon;
                return (
                  <Table.Row key={app.id}>
                    <Table.Cell>
                      <span className="flex items-center gap-2">
                        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-aether-brand-subtle text-aether-brand">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="text-sm font-medium text-aether-default">
                          {app.name}
                        </span>
                      </span>
                    </Table.Cell>
                    <Table.Cell className="max-w-xl text-xs leading-5 text-aether-subtle">
                      {app.description}
                    </Table.Cell>
                    <Table.Cell>
                      {app.defaultPrimary ? (
                        <Badge variant="outline">Yes</Badge>
                      ) : (
                        <span className="text-xs text-aether-subtle">No</span>
                      )}
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </AdminTable>
          </AdminCard>
        );
      })}
    </div>
  );
}

function InstalledAppsSection() {
  const navQuery = api.navigation.get.useQuery(undefined, { retry: false });
  const prefs = navQuery.data?.preferences ?? {
    order: [],
    pinned: [],
    hidden: [],
  };
  const resolved = resolveAppNavigation(prefs, navQuery.data?.policies ?? []);
  const disabledCount = resolved.disabledByOrg.size;
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 sm:p-6">
      {navQuery.isLoading && <AdminLoading label="Loading installed applications" />}
      {navQuery.isError && (
        <AdminError
          message="Could not load organization app policies."
          onRetry={() => void navQuery.refetch()}
        />
      )}
      {!navQuery.isLoading && !navQuery.isError && (
        <AdminCard
          title="Installed applications"
          description={`${resolved.allowed.length} enabled · ${disabledCount} disabled by organization policy.`}
          actions={
            <Link
              href="/meet/settings/admin/organization-policies"
              className="rounded text-xs font-medium text-aether-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-aether-brand"
            >
              Manage policies
            </Link>
          }
        >
          <AdminTable columns={["Application", "Status"]}>
            {MEET_APPS.filter((app) => app.id !== "settings").map((app) => {
              const Icon = app.icon;
              const forced = resolved.forced.has(app.id);
              const disabled = resolved.disabledByOrg.has(app.id);
              return (
                <Table.Row key={app.id}>
                  <Table.Cell>
                    <span className="flex items-center gap-2">
                      <Icon
                        className="size-4 shrink-0 text-aether-subtle"
                        aria-hidden="true"
                      />
                      <span className="text-sm text-aether-default">
                        {app.name}
                      </span>
                    </span>
                  </Table.Cell>
                  <Table.Cell>
                    {forced ? (
                      <Badge>Required</Badge>
                    ) : disabled ? (
                      <Badge variant="error">Disabled</Badge>
                    ) : (
                      <Badge variant="success">Enabled</Badge>
                    )}
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </AdminTable>
        </AdminCard>
      )}
    </div>
  );
}

function ApiAccessSection({ canAdmin }: { canAdmin: boolean }) {
  const keysQuery = api.user.apiKeys.useQuery(undefined, {
    enabled: canAdmin,
    retry: false,
  });
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-4 sm:p-6">
      <AdminCard
        title="API description"
        description="The protected OpenAPI document generated from the server router."
      >
        <Link
          href="/swagger"
          className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-aether-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-aether-brand"
        >
          Open the API documentation
          <ArrowSquareOutIcon className="size-3.5" aria-hidden="true" />
        </Link>
      </AdminCard>

      <AdminCard
        title="Your API keys"
        description="Keys owned by your account in the active organization."
      >
        {!canAdmin && (
          <p className="text-xs leading-5 text-aether-subtle">
            API key access requires the api.read permission.
          </p>
        )}
        {canAdmin && keysQuery.isLoading && (
          <AdminLoading label="Loading API keys" />
        )}
        {canAdmin && keysQuery.isError && (
          <AdminError
            message="Could not load API keys."
            onRetry={() => void keysQuery.refetch()}
          />
        )}
        {canAdmin &&
          !keysQuery.isLoading &&
          !keysQuery.isError &&
          (keysQuery.data?.length ?? 0) === 0 && (
            <p className="text-xs leading-5 text-aether-subtle">
              No API key exists for your account in this organization.
            </p>
          )}
        {canAdmin &&
          !keysQuery.isLoading &&
          !keysQuery.isError &&
          (keysQuery.data?.length ?? 0) > 0 && (
            <AdminTable columns={["Name", "Prefix", "Status", "Last request"]}>
              {keysQuery.data?.map((key) => (
                <Table.Row key={key.id}>
                  <Table.Cell className="text-sm">{key.name}</Table.Cell>
                  <Table.Cell className="font-mono text-xs text-aether-subtle">
                    {key.prefix}…
                  </Table.Cell>
                  <Table.Cell>
                    {key.enabled ? (
                      <Badge variant="success">Enabled</Badge>
                    ) : (
                      <Badge variant="error">Disabled</Badge>
                    )}
                  </Table.Cell>
                  <Table.Cell className="text-xs whitespace-nowrap text-aether-subtle">
                    {formatDateTime(key.lastRequest)}
                  </Table.Cell>
                </Table.Row>
              ))}
            </AdminTable>
          )}
      </AdminCard>
    </div>
  );
}

function SessionsSection() {
  const utils = api.useUtils();
  const sessionsQuery = api.user.listSessions.useQuery(undefined, {
    retry: false,
  });
  const revokeMutation = api.user.revokeSession.useMutation({
    onSuccess: async () => {
      toast.success("Session revoked.");
      await utils.user.listSessions.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Could not revoke the session.");
    },
  });
  const sessions = sessionsQuery.data ?? [];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 sm:p-6">
      {sessionsQuery.isLoading && <AdminLoading label="Loading sessions" />}
      {sessionsQuery.isError && (
        <AdminError
          message="Could not load sessions."
          onRetry={() => void sessionsQuery.refetch()}
        />
      )}
      {!sessionsQuery.isLoading && !sessionsQuery.isError && (
        <AdminCard
          title="Active sessions"
          description="The API returns all organization sessions to owners and only your own sessions to other roles."
        >
          {sessions.length === 0 ? (
            <Empty
              size="sm"
              title="No session"
              description="No active session was returned."
            />
          ) : (
            <AdminTable
              columns={["Account", "IP address", "Created", "Expires", ""]}
            >
              {sessions.map((session) => (
                <Table.Row key={session.id}>
                  <Table.Cell>
                    <span className="text-sm text-aether-default">
                      {displayName(session)}
                    </span>
                    <span className="block text-[11px] text-aether-subtle">
                      {session.email}
                    </span>
                  </Table.Cell>
                  <Table.Cell className="text-xs text-aether-subtle">
                    {session.ipAddress ?? "—"}
                  </Table.Cell>
                  <Table.Cell className="text-xs whitespace-nowrap text-aether-subtle">
                    {formatDateTime(session.createdAt)}
                  </Table.Cell>
                  <Table.Cell className="text-xs whitespace-nowrap text-aether-subtle">
                    {formatDateTime(session.expiresAt)}
                  </Table.Cell>
                  <Table.Cell>
                    {session.isCurrent ? (
                      <Badge variant="outline">Current</Badge>
                    ) : (
                      <Button
                        variant="secondary"
                        size="xs"
                        className="w-auto"
                        loading={revokeMutation.isPending}
                        onClick={() =>
                          revokeMutation.mutate({ sessionId: session.id })
                        }
                      >
                        Revoke
                      </Button>
                    )}
                  </Table.Cell>
                </Table.Row>
              ))}
            </AdminTable>
          )}
        </AdminCard>
      )}
    </div>
  );
}

function AuditLogsSection({
  canReadAudit,
}: {
  canReadAudit: boolean;
}) {
  const [search, setSearch] = React.useState("");
  const logsQuery = api.auditLog.all.useQuery(
    { search: search.trim() || undefined, limit: 100 },
    { enabled: canReadAudit, retry: false },
  );
  const logs = logsQuery.data?.logs ?? [];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 sm:p-6">
      {!canReadAudit && (
        <p className="rounded-md border border-aether-hairline bg-aether-recessed px-3 py-2 text-xs text-aether-subtle">
          Audit log access requires the auditLog.read permission.
        </p>
      )}
      {canReadAudit && (
        <AdminCard
          title="Audit trail"
          description={
            logsQuery.data
              ? `${logsQuery.data.total} entries in the active organization.`
              : "Administrative events recorded for the active organization."
          }
          actions={
            <div className="w-56">
              <Input
                size="sm"
                aria-label="Search audit logs"
                placeholder="Search logs"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full"
              />
            </div>
          }
        >
          {logsQuery.isLoading && <AdminLoading label="Loading audit logs" />}
          {logsQuery.isError && (
            <AdminError
              message="Could not load audit logs."
              onRetry={() => void logsQuery.refetch()}
            />
          )}
          {!logsQuery.isLoading && !logsQuery.isError && logs.length === 0 && (
            <Empty
              size="sm"
              title="No audit entry"
              description="No administrative event matches the current filter."
            />
          )}
          {!logsQuery.isLoading && !logsQuery.isError && logs.length > 0 && (
            <AdminTable
              columns={["Date", "Actor", "Action", "Resource", "Target"]}
            >
              {logs.map((log) => (
                <Table.Row key={log.id}>
                  <Table.Cell className="text-xs whitespace-nowrap text-aether-subtle">
                    {formatDateTime(log.createdAt)}
                  </Table.Cell>
                  <Table.Cell>
                    <span className="text-xs text-aether-default">
                      {log.userEmail}
                    </span>
                    <span className="block text-[11px] text-aether-subtle">
                      {log.userRole}
                    </span>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge variant="outline">{log.action}</Badge>
                  </Table.Cell>
                  <Table.Cell className="text-xs">{log.resourceType}</Table.Cell>
                  <Table.Cell className="max-w-xs truncate text-xs text-aether-subtle">
                    {log.resourceName ?? log.resourceId ?? "—"}
                  </Table.Cell>
                </Table.Row>
              ))}
            </AdminTable>
          )}
        </AdminCard>
      )}
    </div>
  );
}

function ServiceHealthSection() {
  const healthQuery = api.settings.health.useQuery(undefined, {
    refetchInterval: 15000,
    retry: false,
  });
  const cloudQuery = api.settings.isCloud.useQuery(undefined, { retry: false });
  const productQuery = api.settings.getProduct.useQuery(undefined, {
    retry: false,
  });
  const healthy =
    healthQuery.isSuccess && healthQuery.data?.status === "ok";
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 p-4 sm:p-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <AdminStatCard
          label="Backend health"
          value={
            healthQuery.isLoading
              ? "…"
              : healthQuery.isError
                ? "Unavailable"
                : healthy
                  ? "Healthy"
                  : "Degraded"
          }
          tone={healthy ? "success" : "warning"}
          caption="settings.health"
        />
        <AdminStatCard
          label="Deployment"
          value={
            cloudQuery.isLoading
              ? "…"
              : cloudQuery.data
                ? "Cloud"
                : "Self-hosted"
          }
          caption="settings.isCloud"
        />
        <AdminStatCard
          label="Product edition"
          value={
            productQuery.isLoading
              ? "…"
              : typeof productQuery.data === "string"
                ? productQuery.data
                : "—"
          }
          caption="settings.getProduct"
        />
      </div>
      {healthQuery.isError && (
        <AdminError
          message="The backend health check failed."
          onRetry={() => void healthQuery.refetch()}
        />
      )}
      <AdminCard
        title="Health check"
        description="Live response from the database connectivity check."
        actions={
          <Button
            variant="secondary"
            size="sm"
            className="w-auto"
            loading={healthQuery.isFetching}
            onClick={() => void healthQuery.refetch()}
          >
            Refresh
          </Button>
        }
      >
        {healthQuery.isLoading ? (
          <AdminLoading label="Checking service health" />
        ) : healthQuery.isError ? (
          <p className="text-xs text-aether-danger">
            Health endpoint unreachable.
          </p>
        ) : (
          <p className="text-xs leading-5 text-aether-subtle">
            Status:{" "}
            <span className="font-medium text-aether-default">
              {healthQuery.data?.status ?? "unknown"}
            </span>
            . Last checked {formatDateTime(healthQuery.dataUpdatedAt)}.
          </p>
        )}
      </AdminCard>
    </div>
  );
}

function PlannedSection({ item }: { item: AdminNavItem }) {
  return (
    <AdminPlannedSection
      title={item.title}
      description={`${item.description} This page is clearly marked as planned and does not simulate data or configuration.`}
      item={item}
    />
  );
}

export function AdminSectionView({
  item,
  activeOrganizationId,
  currentRole,
  currentUserId,
  canAdmin,
  permissions,
}: {
  item: AdminNavItem;
  activeOrganizationId: string | null;
  currentRole: string | null;
  currentUserId: string | null;
  canAdmin: boolean;
  permissions: ResolvedPermissions | undefined;
}) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-aether-canvas">
      <AdminPageHeader
        groupLabel={
          findAdminGroupForItem(item.key)?.label ?? "Administration"
        }
        item={item}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {item.key === "dashboard" && (
          <DashboardSection
            canAdmin={canAdmin}
            activeOrganizationId={activeOrganizationId}
            permissions={permissions}
          />
        )}
        {item.key === "organization" && activeOrganizationId && (
          <OrganizationGeneralSection
            activeOrganizationId={activeOrganizationId}
            currentRole={currentRole}
          />
        )}
        {item.key === "organization-policies" && (
          <OrganizationPoliciesSection />
        )}
        {item.key === "users" && (
          <UsersSection
            currentRole={currentRole}
            currentUserId={currentUserId}
          />
        )}
        {item.key === "roles" && <RolesSection permissions={permissions} />}
        {item.key === "invitations" && (
          <InvitationsSection canAdmin={canAdmin} />
        )}
        {item.key === "teams" && <TeamsSection />}
        {item.key === "channels" && <ChannelsSection />}
        {item.key === "apps" && <AppCatalogSection />}
        {item.key === "installed-apps" && <InstalledAppsSection />}
        {item.key === "api-access" && <ApiAccessSection canAdmin={canAdmin} />}
        {item.key === "sessions" && <SessionsSection />}
        {item.key === "audit-logs" && (
          <AuditLogsSection canReadAudit={Boolean(permissions?.auditLog?.read)} />
        )}
        {item.key === "service-health" && <ServiceHealthSection />}
        {![
          "dashboard",
          "organization",
          "organization-policies",
          "users",
          "roles",
          "invitations",
          "teams",
          "channels",
          "apps",
          "installed-apps",
          "api-access",
          "sessions",
          "audit-logs",
          "service-health",
        ].includes(item.key) && <PlannedSection item={item} />}
      </div>
    </div>
  );
}
