import { Button, Empty, Loader, Text } from "@aether-meet/react";
import { ShieldCheckIcon, WarningCircleIcon } from "@phosphor-icons/react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { getMeetLayout } from "@/components/meet/meet-layout";
import { useMeetAccount } from "@/components/meet/meet-account-provider";
import {
  findAdminNavItem,
  type AdminNavItem,
} from "@/components/meet/meet-admin-navigation";
import { AdminSectionView } from "@/components/meet/meet-admin-sections";
import { AdminPageHeader } from "@/components/meet/meet-admin-ui";
import { requireMeetSession } from "@/components/meet/meet-require-session";
import type { NextPageWithLayout } from "@/pages/_app";
import { api } from "@/utils/api";

const FALLBACK_ITEM: AdminNavItem = {
  key: "dashboard",
  title: "Dashboard",
  href: "/meet/settings/admin",
  icon: ShieldCheckIcon,
  status: "functional",
  description: "Organization overview with real backend data.",
};

const AdminPage: NextPageWithLayout = () => {
  const router = useRouter();
  const rawSection = router.query.section;
  const sectionKey = Array.isArray(rawSection)
    ? rawSection.join("/")
    : (rawSection ?? "dashboard");
  const item = findAdminNavItem(sectionKey);
  const {
    activeOrganizationId,
    organizations,
    organizationsLoading,
    switchOrganization,
    switchingOrganization,
  } = useMeetAccount();

  const userQuery = api.user.get.useQuery(undefined, {
    enabled: Boolean(activeOrganizationId),
    retry: false,
  });
  const permissionsQuery = api.user.getPermissions.useQuery(undefined, {
    enabled: Boolean(activeOrganizationId),
    retry: false,
  });

  const currentRole = userQuery.data?.role ?? null;
  const currentUserId = userQuery.data?.userId ?? null;
  const permissions = permissionsQuery.data;
  const canAdmin =
    currentRole === "owner" ||
    currentRole === "admin" ||
    Boolean(
      permissions?.member?.read ||
        permissions?.member?.update ||
        permissions?.auditLog?.read ||
        permissions?.api?.read,
    );

  const loadingProfile =
    Boolean(activeOrganizationId) &&
    (userQuery.isLoading || permissionsQuery.isLoading);

  return (
    <>
      <Head>
        <title>{(item?.title ?? "Admin") + " | Aether Meet Admin"}</title>
      </Head>
      {!item ? (
        <div className="flex h-full flex-1 items-center justify-center p-6">
          <Empty
            size="base"
            className="max-w-xl"
            icon={
              <WarningCircleIcon
                className="size-10 text-aether-subtle"
                aria-hidden="true"
              />
            }
            title="Administration page not found"
            description="This administration page does not exist."
            contents={
              <Link
                href="/meet/settings/admin"
                className="inline-flex h-8 items-center rounded-md border border-aether-line bg-aether-base px-3 text-sm text-aether-default outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
              >
                Back to dashboard
              </Link>
            }
          />
        </div>
      ) : !activeOrganizationId ? (
        <div className="flex h-full min-h-0 flex-1 flex-col bg-aether-canvas">
          <AdminPageHeader groupLabel="Overview" item={FALLBACK_ITEM} />
          <div className="flex min-h-0 flex-1 items-center justify-center p-6">
            <Empty
              size="base"
              className="max-w-xl"
              icon={
                <ShieldCheckIcon
                  className="size-10 text-aether-subtle"
                  aria-hidden="true"
                />
              }
              title="Select an organization"
              description="The Admin Control Center requires an explicitly selected organization. Choose one to continue."
              contents={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {organizationsLoading && <Loader size={16} />}
                  {!organizationsLoading &&
                    organizations.map((organization) => (
                      <Button
                        key={organization.id}
                        variant="secondary"
                        size="sm"
                        className="w-auto"
                        loading={switchingOrganization === organization.id}
                        disabled={switchingOrganization !== null}
                        onClick={() => void switchOrganization(organization.id)}
                      >
                        {organization.name}
                      </Button>
                    ))}
                  {!organizationsLoading && organizations.length === 0 && (
                    <Text variant="secondary" size="sm" as="p">
                      No organization is linked to this account.
                    </Text>
                  )}
                </div>
              }
            />
          </div>
        </div>
      ) : loadingProfile ? (
        <div
          className="flex h-full flex-1 items-center justify-center gap-2 bg-aether-base"
          role="status"
          aria-live="polite"
        >
          <Loader size={16} />
          <Text variant="secondary" size="sm" as="span">
            Checking administration access
          </Text>
        </div>
      ) : !canAdmin ? (
        <div className="flex h-full flex-1 items-center justify-center p-6">
          <Empty
            size="base"
            className="max-w-xl"
            icon={
              <ShieldCheckIcon
                className="size-10 text-aether-subtle"
                aria-hidden="true"
              />
            }
            title="Administration access required"
            description="Your role in the active organization does not grant access to the Admin Control Center. Administrative operations are also enforced by the server."
            contents={
              <Link
                href="/meet"
                className="inline-flex h-8 items-center rounded-md border border-aether-line bg-aether-base px-3 text-sm text-aether-default outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
              >
                Back to Aether Meet
              </Link>
            }
          />
        </div>
      ) : (
        <AdminSectionView
          item={item}
          activeOrganizationId={activeOrganizationId}
          currentRole={currentRole}
          currentUserId={currentUserId}
          canAdmin={canAdmin}
          permissions={permissions}
        />
      )}
    </>
  );
};

AdminPage.getLayout = getMeetLayout;

export default AdminPage;
export const getServerSideProps = requireMeetSession;
