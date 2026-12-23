import {
  Badge,
  Banner,
  Breadcrumbs,
  Button,
  Empty,
  Loader,
  Table,
  Text,
  cn,
} from "@aether-meet/react";
import { WarningCircleIcon } from "@phosphor-icons/react";
import Link from "next/link";
import * as React from "react";
import type { AdminNavItem } from "./meet-admin-navigation";

export function AdminPageHeader({
  groupLabel,
  item,
  actions,
  children,
}: {
  groupLabel: string;
  item: AdminNavItem;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="shrink-0 border-b border-aether-line bg-aether-base px-3 pt-3 sm:px-6">
      <Breadcrumbs size="sm">
        <Breadcrumbs.Link href="/meet/settings/admin">
          Admin center
        </Breadcrumbs.Link>
        <Breadcrumbs.Separator />
        <Breadcrumbs.Current>{groupLabel}</Breadcrumbs.Current>
        {item.key !== "dashboard" && (
          <>
            <Breadcrumbs.Separator />
            <Breadcrumbs.Link href={item.href}>{item.title}</Breadcrumbs.Link>
          </>
        )}
      </Breadcrumbs>
      <div className="flex flex-wrap items-end justify-between gap-3 py-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Text
              variant="heading"
              as="h1"
              DANGEROUS_className="truncate text-xl font-semibold text-aether-default"
            >
              {item.title}
            </Text>
            {item.status === "planned" && <Badge variant="outline">Planned</Badge>}
          </div>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-aether-subtle">
            {item.description}
          </p>
          {children}
        </div>
        {actions && (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        )}
      </div>
    </header>
  );
}

export function AdminStatCard({
  label,
  value,
  caption,
  loading,
  tone,
}: {
  label: string;
  value: React.ReactNode;
  caption?: string;
  loading?: boolean;
  tone?: "success" | "warning" | "neutral";
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-lg border border-aether-line bg-aether-base p-4">
      <span className="text-xs font-medium text-aether-subtle">{label}</span>
      {loading ? (
        <Loader size={16} />
      ) : (
        <span
          className={cn(
            "text-2xl leading-8 font-semibold tabular-nums text-aether-default",
            tone === "success" && "text-aether-success",
            tone === "warning" && "text-aether-warning",
          )}
        >
          {value}
        </span>
      )}
      {caption && (
        <span className="text-[11px] leading-4 text-aether-subtle">
          {caption}
        </span>
      )}
    </div>
  );
}

export function AdminCard({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col rounded-lg border border-aether-line bg-aether-base">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-aether-hairline px-4 py-3">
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
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      <div className="min-w-0 p-4">{children}</div>
    </section>
  );
}

export function AdminTable({
  columns,
  children,
}: {
  columns: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto rounded-md border border-aether-hairline">
      <Table>
        <Table.Header>
          <Table.Row>
            {columns.map((column) => (
              <Table.Head
                key={column}
                className="text-xs whitespace-nowrap text-aether-subtle"
              >
                {column}
              </Table.Head>
            ))}
          </Table.Row>
        </Table.Header>
        <Table.Body>{children}</Table.Body>
      </Table>
    </div>
  );
}

export function AdminLoading({ label = "Loading" }: { label?: string }) {
  return (
    <div
      className="flex items-center justify-center gap-2 py-10"
      role="status"
      aria-live="polite"
    >
      <Loader size={16} />
      <Text variant="secondary" size="sm" as="span">
        {label}
      </Text>
    </div>
  );
}

export function AdminError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Banner
        variant="error"
        size="sm"
        icon={<WarningCircleIcon className="size-4" />}
        description={message}
      />
      {onRetry && (
        <Button
          variant="secondary"
          size="sm"
          className="w-auto self-start"
          onClick={onRetry}
        >
          Retry
        </Button>
      )}
    </div>
  );
}

export function AdminPlannedSection({
  title,
  description,
  item,
}: {
  title: string;
  description: string;
  item: AdminNavItem;
}) {
  const Icon = item.icon;
  return (
    <div className="flex items-center justify-center p-6">
      <Empty
        size="base"
        className="max-w-xl"
        icon={<Icon className="size-10 text-aether-subtle" aria-hidden="true" />}
        title={`${title} is planned`}
        description={description}
        contents={
          <Badge variant="beta">No backend contract yet</Badge>
        }
      />
    </div>
  );
}

export function AdminInlineLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 rounded text-xs font-medium text-aether-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-aether-brand"
    >
      {children}
    </Link>
  );
}
