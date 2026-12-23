import type { Icon } from "@phosphor-icons/react";
import {
  AddressBookIcon,
  BellIcon,
  BuildingsIcon,
  CalendarBlankIcon,
  ChartBarIcon,
  ChatCircleDotsIcon,
  EnvelopeSimpleIcon,
  FolderIcon,
  GearSixIcon,
  KeyIcon,
  PhoneIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  SparkleIcon,
  SquaresFourIcon,
  UsersThreeIcon,
  VideoCameraIcon,
} from "@phosphor-icons/react";

export type AdminSectionStatus = "functional" | "planned";

export interface AdminNavItem {
  key: string;
  title: string;
  href: string;
  icon: Icon;
  status: AdminSectionStatus;
  description: string;
}

export interface AdminNavGroup {
  key: string;
  label: string;
  items: AdminNavItem[];
}

function item(
  key: string,
  groupKey: string,
  title: string,
  icon: Icon,
  status: AdminSectionStatus,
  description: string,
): AdminNavItem {
  return {
    key,
    title,
    href:
      key === "dashboard"
        ? "/meet/settings/admin"
        : `/meet/settings/admin/${key}`,
    icon,
    status,
    description,
  };
}

export const ADMIN_NAV_GROUPS: readonly AdminNavGroup[] = [
  {
    key: "overview",
    label: "Overview",
    items: [
      item(
        "dashboard",
        "overview",
        "Dashboard",
        SquaresFourIcon,
        "functional",
        "Organization overview with real backend data.",
      ),
    ],
  },
  {
    key: "organization",
    label: "Organization",
    items: [
      item(
        "organization",
        "organization",
        "General",
        GearSixIcon,
        "functional",
        "Organization name and default role.",
      ),
      item(
        "domains",
        "organization",
        "Domains",
        BuildingsIcon,
        "planned",
        "Custom domain management is not connected yet.",
      ),
      item(
        "organization-policies",
        "organization",
        "Organization policies",
        SlidersHorizontalIcon,
        "functional",
        "Application availability and requirements for this organization.",
      ),
    ],
  },
  {
    key: "identity",
    label: "Identity & Access",
    items: [
      item(
        "users",
        "identity",
        "Users",
        UsersThreeIcon,
        "functional",
        "Members of the active organization.",
      ),
      item(
        "groups",
        "identity",
        "Groups",
        UsersThreeIcon,
        "planned",
        "Group management is not available in the backend yet.",
      ),
      item(
        "roles",
        "identity",
        "Roles & Permissions",
        SlidersHorizontalIcon,
        "functional",
        "Built-in and custom roles with resolved permissions.",
      ),
      item(
        "authentication",
        "identity",
        "Authentication",
        KeyIcon,
        "planned",
        "Identity provider configuration screens are planned.",
      ),
      item(
        "invitations",
        "identity",
        "Invitations",
        EnvelopeSimpleIcon,
        "functional",
        "Invite people and manage pending invitations.",
      ),
    ],
  },
  {
    key: "communication",
    label: "Communication",
    items: [
      item(
        "teams",
        "communication",
        "Teams",
        UsersThreeIcon,
        "functional",
        "Teams in the active organization.",
      ),
      item(
        "channels",
        "communication",
        "Channels",
        ChatCircleDotsIcon,
        "functional",
        "Channels in the teams you can access.",
      ),
      item(
        "messaging-policies",
        "communication",
        "Messaging policies",
        ChatCircleDotsIcon,
        "planned",
        "Messaging policies are not available in the API yet.",
      ),
      item(
        "meeting-policies",
        "communication",
        "Meeting policies",
        VideoCameraIcon,
        "planned",
        "Meeting policies are not available in the API yet.",
      ),
      item(
        "external-communication",
        "communication",
        "External communication",
        AddressBookIcon,
        "planned",
        "External federation controls are planned.",
      ),
    ],
  },
  {
    key: "applications",
    label: "Applications",
    items: [
      item(
        "apps",
        "applications",
        "Application catalog",
        SquaresFourIcon,
        "functional",
        "Applications registered in Aether Meet.",
      ),
      item(
        "installed-apps",
        "applications",
        "Installed applications",
        FolderIcon,
        "functional",
        "Applications enabled for the active organization.",
      ),
      item(
        "integrations",
        "applications",
        "Integrations",
        CalendarBlankIcon,
        "planned",
        "Third-party integrations are planned.",
      ),
      item(
        "api-access",
        "applications",
        "API access",
        KeyIcon,
        "functional",
        "API keys and the OpenAPI description.",
      ),
      item(
        "webhooks",
        "applications",
        "Webhooks",
        PhoneIcon,
        "planned",
        "Outbound webhooks are not available in the backend yet.",
      ),
    ],
  },
  {
    key: "ai",
    label: "AI & Copilot",
    items: [
      item(
        "ai/providers",
        "ai",
        "Providers",
        SparkleIcon,
        "planned",
        "AI provider connections are planned and need encrypted credential storage.",
      ),
      item(
        "ai/models",
        "ai",
        "Models",
        SparkleIcon,
        "planned",
        "Model catalog and default selection are planned.",
      ),
      item(
        "ai/agents",
        "ai",
        "Agents",
        SparkleIcon,
        "planned",
        "Agent configuration is planned.",
      ),
      item(
        "ai/tool-permissions",
        "ai",
        "Tool permissions",
        SlidersHorizontalIcon,
        "planned",
        "Agent tool permissions are planned.",
      ),
      item(
        "ai/usage",
        "ai",
        "Usage and quotas",
        BellIcon,
        "planned",
        "AI usage metering is planned.",
      ),
      item(
        "ai/policies",
        "ai",
        "AI policies",
        SlidersHorizontalIcon,
        "planned",
        "Organization AI policies are planned.",
      ),
    ],
  },
  {
    key: "security",
    label: "Security & Compliance",
    items: [
      item(
        "security-policies",
        "security",
        "Security policies",
        ShieldCheckIcon,
        "planned",
        "Organization security policies are planned.",
      ),
      item(
        "sessions",
        "security",
        "Sessions",
        KeyIcon,
        "functional",
        "Active sessions you can revoke.",
      ),
      item(
        "mfa",
        "security",
        "MFA",
        ShieldCheckIcon,
        "planned",
        "Multi-factor policy controls are planned.",
      ),
      item(
        "audit-logs",
        "security",
        "Audit logs",
        EnvelopeSimpleIcon,
        "functional",
        "Administrative events recorded for this organization.",
      ),
      item(
        "data-retention",
        "security",
        "Data retention",
        FolderIcon,
        "planned",
        "Retention rules are planned.",
      ),
      item(
        "compliance",
        "security",
        "Compliance",
        ShieldCheckIcon,
        "planned",
        "Compliance reports are planned.",
      ),
    ],
  },
  {
    key: "monitoring",
    label: "Monitoring",
    items: [
      item(
        "service-health",
        "monitoring",
        "Service health",
        BellIcon,
        "functional",
        "Backend health and deployment mode.",
      ),
      item(
        "usage-analytics",
        "monitoring",
        "Usage analytics",
        ChartBarIcon,
        "planned",
        "Organization-wide usage analytics are not tracked yet.",
      ),
      item(
        "system-events",
        "monitoring",
        "System events",
        BellIcon,
        "planned",
        "Platform system events are planned.",
      ),
    ],
  },
] as const;

export const ADMIN_NAV_ITEMS: AdminNavItem[] = ADMIN_NAV_GROUPS.flatMap(
  (group) => group.items,
);

export function findAdminNavItem(key: string): AdminNavItem | null {
  return ADMIN_NAV_ITEMS.find((entry) => entry.key === key) ?? null;
}

export function findAdminGroupForItem(
  key: string,
): AdminNavGroup | null {
  return (
    ADMIN_NAV_GROUPS.find((group) =>
      group.items.some((entry) => entry.key === key),
    ) ?? null
  );
}
