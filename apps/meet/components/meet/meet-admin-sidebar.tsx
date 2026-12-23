import {
  Button,
  DropdownMenu,
  Sidebar,
  Text,
  cn,
} from "@aether-meet/react";
import {
  CaretDownIcon,
  GearSixIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { useMeetAccount } from "./meet-account-provider";
import { ADMIN_NAV_GROUPS } from "./meet-admin-navigation";
import { meetPathname } from "./meet-navigation";

/**
 * Dedicated contextual sidebar for the Admin Control Center. It replaces the
 * Chat sidebar inside the existing Meet shell when the route is
 * /meet/settings/admin.
 */
export function MeetAdminSidebar() {
  const router = useRouter();
  const pathname = meetPathname(router.asPath);
  const {
    activeOrganizationId,
    organizations,
    organizationsLoading,
    switchOrganization,
    switchingOrganization,
  } = useMeetAccount();
  const activeOrganization =
    organizations.find((org) => org.id === activeOrganizationId) ?? null;

  const handleOrganizationChange = (value: unknown) => {
    if (typeof value !== "string" || value.length === 0) return;
    if (value !== activeOrganizationId) void switchOrganization(value);
  };

  return (
    <Sidebar className="[--sidebar-bg:var(--color-aether-recessed)] [--sidebar-active-bg:var(--color-aether-base)]">
      <Sidebar.ResizeHandle />
      <Sidebar.Header className="h-auto min-h-12 flex-col items-stretch gap-2 px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex size-6 items-center justify-center rounded-md bg-aether-brand-subtle text-aether-brand">
            <ShieldCheckIcon className="size-4" aria-hidden="true" />
          </span>
          <Text
            variant="heading"
            as="h2"
            DANGEROUS_className="min-w-0 flex-1 truncate text-sm font-semibold text-aether-default"
          >
            Admin center
          </Text>
        </div>
        <DropdownMenu>
          <DropdownMenu.Trigger>
            <Button
              variant="secondary"
              size="sm"
              className="w-full justify-between gap-2"
              disabled={organizationsLoading || switchingOrganization !== null}
              aria-label="Active organization"
            >
              <span className="min-w-0 truncate text-left">
                {organizationsLoading
                  ? "Loading organization"
                  : (activeOrganization?.name ?? "Select organization")}
              </span>
              <CaretDownIcon
                className="size-3.5 shrink-0 text-aether-subtle"
                aria-hidden="true"
              />
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content align="start" className="w-64">
            <DropdownMenu.Group>
              <DropdownMenu.Label>Organization</DropdownMenu.Label>
              {organizations.length === 0 ? (
                <div className="px-2 py-1.5 text-xs text-aether-subtle">
                  No organization is linked to this account.
                </div>
              ) : (
                <DropdownMenu.RadioGroup
                  value={activeOrganizationId ?? ""}
                  onValueChange={handleOrganizationChange}
                >
                  {organizations.map((organization) => (
                    <DropdownMenu.RadioItem
                      key={organization.id}
                      value={organization.id}
                      disabled={switchingOrganization !== null}
                    >
                      <span className="truncate">{organization.name}</span>
                      <DropdownMenu.RadioItemIndicator />
                    </DropdownMenu.RadioItem>
                  ))}
                </DropdownMenu.RadioGroup>
              )}
            </DropdownMenu.Group>
          </DropdownMenu.Content>
        </DropdownMenu>
      </Sidebar.Header>
      <Sidebar.Content>
        <nav
          aria-label="Administration sections"
          className="flex flex-col gap-4 px-2 pt-2 pb-4"
        >
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.key} className="flex flex-col gap-0.5">
              <div className="px-2 pb-1 text-[11px] font-semibold text-aether-subtle">
                {group.label}
              </div>
              {group.items.map((entry) => {
                const Icon = entry.icon;
                const active = pathname === entry.href;
                return (
                  <Link
                    key={entry.key}
                    href={entry.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-8 items-center gap-2 rounded-md px-2 text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-aether-brand",
                      active
                        ? "bg-aether-base font-medium text-aether-default shadow-aether-xs ring-1 ring-aether-line"
                        : "text-aether-subtle hover:bg-aether-base/70 hover:text-aether-default",
                    )}
                  >
                    <Icon
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {entry.title}
                    </span>
                    {entry.status === "planned" && (
                      <span
                        className="size-1.5 shrink-0 rounded-full bg-aether-line"
                        title="Planned"
                        aria-label="Planned"
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="mt-auto border-t border-aether-hairline p-2">
          <Link
            href="/meet/settings"
            className="flex h-8 items-center gap-2 rounded-md px-2 text-[13px] text-aether-subtle outline-none transition-colors hover:bg-aether-base/70 hover:text-aether-default focus-visible:ring-2 focus-visible:ring-aether-brand"
          >
            <GearSixIcon className="size-4 shrink-0" aria-hidden="true" />
            Personal settings
          </Link>
        </div>
      </Sidebar.Content>
    </Sidebar>
  );
}
