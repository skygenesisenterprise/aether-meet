import {
  Badge,
  Button,
  Input,
  Loader,
  Switch,
  Text,
} from "@aether-meet/react";
import {
  CaretRightIcon,
  GearSixIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
} from "@phosphor-icons/react";
import Head from "next/head";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { MeetNavigationCustomizeDialog } from "@/components/meet/meet-navigation-customize";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";
import { api } from "@/utils/api";

function SettingsCard({
  id,
  title,
  description,
  children,
  actions,
}: {
  id?: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="flex scroll-mt-4 flex-col gap-3 rounded-lg border border-aether-line bg-aether-base p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Text
            variant="heading"
            as="h2"
            DANGEROUS_className="text-sm font-semibold text-aether-default"
          >
            {title}
          </Text>
          {description && (
            <p className="mt-0.5 text-xs leading-5 text-aether-subtle">
              {description}
            </p>
          )}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

const SettingsPage: NextPageWithLayout = () => {
  const utils = api.useUtils();
  const [customizeOpen, setCustomizeOpen] = React.useState(false);
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");

  const userQuery = api.user.get.useQuery(undefined, { retry: false });
  const permissionsQuery = api.user.getPermissions.useQuery(undefined, {
    retry: false,
  });
  const preferencesQuery = api.activity.preferences.useQuery(undefined, {
    retry: false,
  });
  const sessionsQuery = api.user.listSessions.useQuery(undefined, {
    retry: false,
  });

  React.useEffect(() => {
    if (!userQuery.data?.user) return;
    setFirstName(userQuery.data.user.firstName ?? "");
    setLastName(userQuery.data.user.lastName ?? "");
  }, [userQuery.data]);

  const updateProfile = api.user.update.useMutation({
    onSuccess: async () => {
      toast.success("Profile updated.");
      await utils.user.get.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Could not update the profile.");
    },
  });

  const updatePreferences = api.activity.updatePreferences.useMutation({
    onSuccess: async () => {
      toast.success("Notification preferences updated.");
      await utils.activity.preferences.invalidate();
    },
    onError: (error) => {
      toast.error(
        error.message || "Could not update notification preferences.",
      );
    },
  });

  const revokeSession = api.user.revokeSession.useMutation({
    onSuccess: async () => {
      toast.success("Session revoked.");
      await utils.user.listSessions.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Could not revoke the session.");
    },
  });

  const role = userQuery.data?.role ?? null;
  const canAdmin =
    role === "owner" ||
    role === "admin" ||
    Boolean(
      permissionsQuery.data?.member?.read ||
        permissionsQuery.data?.member?.update ||
        permissionsQuery.data?.auditLog?.read,
    );

  const profileDirty =
    Boolean(userQuery.data?.user) &&
    ((firstName.trim() || "") !== (userQuery.data?.user?.firstName ?? "") ||
      (lastName.trim() || "") !== (userQuery.data?.user?.lastName ?? ""));

  return (
    <>
      <Head>
        <title>Settings | Aether Meet</title>
      </Head>
      <div className="flex h-full min-h-0 flex-1 flex-col bg-aether-base">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-3 sm:px-4">
          <Text
            variant="heading"
            as="h1"
            DANGEROUS_className="min-w-0 flex-1 truncate text-sm font-semibold"
          >
            Settings
          </Text>
          {canAdmin && (
            <Link
              href="/meet/settings/admin"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-aether-line bg-aether-base px-2.5 text-xs font-medium text-aether-default outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
            >
              <ShieldCheckIcon className="size-4" aria-hidden="true" />
              Admin center
            </Link>
          )}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
            <p className="text-xs leading-5 text-aether-subtle">
              Personal settings apply only to your account. Organization-wide
              administration is available in the Admin center.
            </p>

            <SettingsCard
              title="Profile"
              description="Your name in conversations and organizations."
            >
              {userQuery.isLoading ? (
                <div className="flex items-center gap-2 text-xs text-aether-subtle">
                  <Loader size={14} />
                  Loading profile
                </div>
              ) : userQuery.isError || !userQuery.data ? (
                <p className="text-xs text-aether-subtle">
                  Could not load your profile.
                </p>
              ) : (
                <form
                  className="flex flex-col gap-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    updateProfile.mutate({
                      firstName: firstName.trim(),
                      lastName: lastName.trim(),
                    });
                  }}
                >
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="settings-email"
                      className="text-xs font-medium text-aether-default"
                    >
                      Email
                    </label>
                    <Input
                      id="settings-email"
                      aria-label="Email"
                      size="sm"
                      value={userQuery.data.user.email}
                      disabled
                      className="w-full"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="settings-first-name"
                        className="text-xs font-medium text-aether-default"
                      >
                        First name
                      </label>
                      <Input
                        id="settings-first-name"
                        aria-label="First name"
                        size="sm"
                        value={firstName}
                        onChange={(event) => setFirstName(event.target.value)}
                        className="w-full"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="settings-last-name"
                        className="text-xs font-medium text-aether-default"
                      >
                        Last name
                      </label>
                      <Input
                        id="settings-last-name"
                        aria-label="Last name"
                        size="sm"
                        value={lastName}
                        onChange={(event) => setLastName(event.target.value)}
                        className="w-full"
                      />
                    </div>
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    className="w-auto self-start"
                    loading={updateProfile.isPending}
                    disabled={!profileDirty || updateProfile.isPending}
                  >
                    Save profile
                  </Button>
                </form>
              )}
            </SettingsCard>

            <SettingsCard
              id="notifications"
              title="Notifications"
              description="In-app notifications by activity category. Push and email delivery are not connected yet."
            >
              {preferencesQuery.isLoading && (
                <div className="flex items-center gap-2 text-xs text-aether-subtle">
                  <Loader size={14} />
                  Loading notification preferences
                </div>
              )}
              {preferencesQuery.isError && (
                <p className="text-xs text-aether-subtle">
                  Could not load notification preferences.
                </p>
              )}
              {preferencesQuery.data && (
                <ul className="flex flex-col divide-y divide-aether-hairline">
                  {preferencesQuery.data.categories.map((category) => (
                    <li
                      key={category.category}
                      className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <span className="block text-sm text-aether-default">
                          {category.label}
                        </span>
                        <span className="block text-[11px] text-aether-subtle">
                          In-app notifications
                        </span>
                      </div>
                      <Switch
                        size="sm"
                        aria-label={`In-app notifications for ${category.label}`}
                        checked={category.inAppEnabled}
                        disabled={updatePreferences.isPending}
                        onCheckedChange={(checked) =>
                          updatePreferences.mutate({
                            categories: preferencesQuery.data.categories.map(
                              (item) => ({
                                category: item.category,
                                inAppEnabled:
                                  item.category === category.category
                                    ? checked
                                    : item.inAppEnabled,
                                soundEnabled: item.soundEnabled,
                              }),
                            ),
                          })
                        }
                      />
                    </li>
                  ))}
                </ul>
              )}
            </SettingsCard>

            <SettingsCard
              title="Devices and sessions"
              description="Sessions returned by the account API. Revoking signs out that session."
            >
              {sessionsQuery.isLoading && (
                <div className="flex items-center gap-2 text-xs text-aether-subtle">
                  <Loader size={14} />
                  Loading sessions
                </div>
              )}
              {sessionsQuery.isError && (
                <p className="text-xs text-aether-subtle">
                  Could not load sessions.
                </p>
              )}
              {sessionsQuery.data && (
                <ul className="flex flex-col gap-2">
                  {sessionsQuery.data.map((session) => (
                    <li
                      key={session.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-aether-hairline px-2.5 py-2"
                    >
                      <div className="min-w-0">
                        <span className="block truncate text-xs text-aether-default">
                          {session.userAgent || "Unknown device"}
                        </span>
                        <span className="block text-[11px] text-aether-subtle">
                          {session.ipAddress || "Unknown IP"}
                          {session.isCurrent ? " · Current session" : ""}
                        </span>
                      </div>
                      {session.isCurrent ? (
                        <Badge variant="outline">Current</Badge>
                      ) : (
                        <Button
                          variant="secondary"
                          size="xs"
                          className="w-auto"
                          loading={revokeSession.isPending}
                          onClick={() =>
                            revokeSession.mutate({ sessionId: session.id })
                          }
                        >
                          Revoke
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </SettingsCard>

            <section
              aria-labelledby="settings-navigation"
              className="flex flex-col gap-3 rounded-lg border border-aether-line bg-aether-base p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-aether-brand-subtle text-aether-brand">
                  <SlidersHorizontalIcon
                    className="size-5"
                    aria-hidden="true"
                  />
                </span>
                <div className="min-w-0">
                  <Text
                    variant="heading"
                    as="h2"
                    id="settings-navigation"
                    DANGEROUS_className="text-sm font-semibold text-aether-default"
                  >
                    Navigation
                  </Text>
                  <p className="mt-0.5 text-xs leading-5 text-aether-subtle">
                    Reorder applications, pin the ones you use most, hide
                    optional applications, or restore the default layout.
                  </p>
                </div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={SlidersHorizontalIcon}
                className="w-auto shrink-0"
                onClick={() => setCustomizeOpen(true)}
              >
                Customize navigation
              </Button>
            </section>

            <SettingsCard
              title="Appearance, privacy, accessibility"
              description="Preferences without a backend contract yet."
            >
              <p className="text-xs leading-5 text-aether-subtle">
                Light and dark themes are available from the header menu.
                Privacy, accessibility, language and personal device
                preferences are not stored by the backend yet and are not
                simulated here.
              </p>
            </SettingsCard>

            {canAdmin && (
              <Link
                href="/meet/settings/admin"
                className="flex items-center gap-3 rounded-lg border border-aether-line bg-aether-base p-4 outline-none transition-colors hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
              >
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-aether-brand-subtle text-aether-brand">
                  <GearSixIcon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-aether-default">
                    Admin Control Center
                  </span>
                  <span className="block text-xs leading-5 text-aether-subtle">
                    Manage users, organization policies, applications, security
                    and monitoring for the active organization.
                  </span>
                </span>
                <CaretRightIcon
                  className="size-4 shrink-0 text-aether-subtle"
                  aria-hidden="true"
                />
              </Link>
            )}
          </div>
        </div>
      </div>

      <MeetNavigationCustomizeDialog
        open={customizeOpen}
        onOpenChange={setCustomizeOpen}
      />
    </>
  );
};

SettingsPage.getLayout = getMeetLayout;

export default SettingsPage;
export const getServerSideProps = requireMeetSession;
