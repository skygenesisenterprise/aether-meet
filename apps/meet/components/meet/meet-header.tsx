import {
	Button,
	cn,
	Dialog,
	DropdownMenu,
	Input,
	Loader,
	Text,
} from "@aether-meet/react";
import {
	CaretDownIcon,
	CaretLeftIcon,
	CaretRightIcon,
	DotsThreeIcon,
	GearSixIcon,
	MagnifyingGlassIcon,
	MoonIcon,
	SignOutIcon,
	SunIcon,
	UserPlusIcon,
} from "@phosphor-icons/react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/router";
import * as React from "react";
import { useMeetAccount } from "./meet-account-provider";
import { MeetAvatar } from "./meet-avatar";
import { MEET_NAV_ITEMS } from "./meet-navigation";
import { PRESENCE_OPTIONS, type PresenceStatus } from "./meet-presence";

/** Global top bar: name, search, options and account menu (Teams layout). */
export function MeetHeader() {
	const router = useRouter();
	const {
		user,
		activeOrganizationId,
		organizations,
		organizationsLoading,
		organizationsError,
		refreshOrganizations,
		switchOrganization,
		switchingOrganization,
		presence,
		setPresence,
		signOut,
		signingOut,
	} = useMeetAccount();
	const { resolvedTheme, setTheme } = useTheme();

	const [searchOpen, setSearchOpen] = React.useState(false);
	const [searchQuery, setSearchQuery] = React.useState("");
	const [shortcutLabel, setShortcutLabel] = React.useState("Ctrl K");
	const [mounted, setMounted] = React.useState(false);

	React.useEffect(() => {
		setMounted(true);
		setShortcutLabel(/mac/i.test(navigator.platform) ? "⌘K" : "Ctrl K");
	}, []);

	React.useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (
				(event.metaKey || event.ctrlKey) &&
				event.key.toLowerCase() === "k"
			) {
				event.preventDefault();
				setSearchOpen((open) => !open);
			}
		};
		document.addEventListener("keydown", onKeyDown);
		return () => document.removeEventListener("keydown", onKeyDown);
	}, []);

	const normalizedQuery = searchQuery.trim().toLowerCase();
	const searchResults = React.useMemo(
		() =>
			normalizedQuery.length === 0
				? MEET_NAV_ITEMS
				: MEET_NAV_ITEMS.filter((item) =>
						item.label.toLowerCase().includes(normalizedQuery),
					),
		[normalizedQuery],
	);

	const closeSearch = () => {
		setSearchOpen(false);
		setSearchQuery("");
	};

	const handlePresenceChange = (value: unknown) => {
		const option = PRESENCE_OPTIONS.find((item) => item.value === value);
		if (option) setPresence(option.value satisfies PresenceStatus);
	};

	const handleOrganizationChange = (value: unknown) => {
		if (typeof value !== "string" || value.length === 0) return;
		if (value !== activeOrganizationId) {
			void switchOrganization(value);
		}
	};

	const displayName = user?.name ?? "Aether Meet account";
	const displayEmail = user?.email ?? "";
	const isDark = mounted && resolvedTheme === "dark";

	return (
		<header className="flex h-12 shrink-0 items-center gap-2 border-b border-aether-line bg-aether-base px-3 sm:px-4">
			<Link
				href="/meet"
				aria-label="Aether Meet home"
				className="ml-2 flex size-8 shrink-0 items-center justify-center rounded-lg text-aether-default outline-none transition-colors hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand sm:ml-1"
			>
				<span
					aria-hidden="true"
					className="size-6 bg-current [-webkit-mask-image:url(/icon.svg)] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain] [mask-image:url(/icon.svg)] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
				/>
			</Link>
			<Link
				href="/meet"
				className="ml-5 flex shrink-0 items-center rounded-lg px-1 py-1 text-sm font-semibold tracking-tight text-aether-default outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
			>
				Aether Meet
			</Link>

			<div className="flex min-w-0 flex-1 items-center justify-center gap-0.5 px-1 sm:px-4">
				<div className="hidden items-center gap-0.5 sm:flex">
					<Button
						variant="ghost"
						shape="square"
						size="sm"
						icon={CaretLeftIcon}
						aria-label="Go back"
						onClick={() => window.history.back()}
					/>
					<Button
						variant="ghost"
						shape="square"
						size="sm"
						icon={CaretRightIcon}
						aria-label="Go forward"
						onClick={() => window.history.forward()}
					/>
				</div>
				<Button
					variant="secondary"
					size="sm"
					className="w-full max-w-xl justify-start gap-2 bg-aether-recessed text-aether-subtle shadow-none hover:bg-aether-fill"
					aria-label="Search"
					aria-keyshortcuts="Control+K Meta+K"
					onClick={() => setSearchOpen(true)}
				>
					<MagnifyingGlassIcon className="size-4" aria-hidden="true" />
					<span className="flex-1 truncate text-left">Search</span>
					<kbd className="hidden rounded border border-aether-line bg-aether-base px-1.5 py-0.5 font-sans text-[10px] text-aether-subtle sm:inline">
						{shortcutLabel}
					</kbd>
				</Button>
			</div>

			<DropdownMenu>
				<DropdownMenu.Trigger>
					<Button
						variant="ghost"
						shape="square"
						size="sm"
						icon={DotsThreeIcon}
						aria-label="More options"
					/>
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" className="w-56">
					<DropdownMenu.LinkItem href="/meet/settings" icon={GearSixIcon}>
						Settings
					</DropdownMenu.LinkItem>
					<DropdownMenu.Item
						icon={isDark ? SunIcon : MoonIcon}
						onClick={() => setTheme(isDark ? "light" : "dark")}
					>
						{isDark ? "Switch to light theme" : "Switch to dark theme"}
					</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu>

			<DropdownMenu>
				<DropdownMenu.Trigger>
					<button
						type="button"
						aria-label="Account menu"
						className="flex items-center gap-1 rounded-lg p-0.5 outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
					>
						<MeetAvatar
							name={displayName}
							image={user?.image ?? null}
							presence={presence}
						/>
						<CaretDownIcon
							className="size-3.5 text-aether-subtle"
							aria-hidden="true"
						/>
					</button>
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" className="w-72">
					<div className="flex items-center gap-3 px-2 py-2">
						<MeetAvatar
							name={displayName}
							image={user?.image ?? null}
							presence={presence}
							size="lg"
						/>
						<div className="min-w-0">
							<Text size="sm" bold truncate as="p">
								{displayName}
							</Text>
							<Text variant="secondary" size="xs" truncate as="p">
								{displayEmail}
							</Text>
						</div>
					</div>

					<DropdownMenu.Separator />
					<DropdownMenu.Group>
						<DropdownMenu.Label>Organization</DropdownMenu.Label>
						{organizationsLoading && (
						<div className="flex items-center gap-2 px-2 py-1.5">
							<Loader size={14} />
							<Text variant="secondary" size="sm" as="span">
								Loading organizations
							</Text>
						</div>
					)}
					{!organizationsLoading && organizationsError && (
						<>
							<div className="px-2 py-1.5">
								<Text variant="error" size="sm" as="p">
									Could not load organizations.
								</Text>
							</div>
							<DropdownMenu.Item
								onClick={() => void refreshOrganizations()}
							>
								Retry
							</DropdownMenu.Item>
						</>
					)}
					{!organizationsLoading &&
						!organizationsError &&
						organizations.length === 0 && (
							<div className="px-2 py-1.5">
								<Text variant="secondary" size="xs" as="p">
									No organization is associated with this account.
								</Text>
							</div>
						)}
					{!organizationsLoading &&
						!organizationsError &&
						organizations.length > 0 && (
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

					<DropdownMenu.Separator />
					<DropdownMenu.Group>
						<DropdownMenu.Label>Presence</DropdownMenu.Label>
						<DropdownMenu.RadioGroup
							value={presence}
							onValueChange={handlePresenceChange}
						>
							{PRESENCE_OPTIONS.map((option) => (
								<DropdownMenu.RadioItem
									key={option.value}
									value={option.value}
								>
									<span
										className={cn(
											"size-2 shrink-0 rounded-full",
											option.dotClassName,
										)}
										aria-hidden="true"
									/>
									{option.label}
									<DropdownMenu.RadioItemIndicator />
								</DropdownMenu.RadioItem>
							))}
						</DropdownMenu.RadioGroup>
					</DropdownMenu.Group>

					<DropdownMenu.Separator />
					<DropdownMenu.Item icon={UserPlusIcon} disabled>
						Add another account (coming soon)
					</DropdownMenu.Item>
					<DropdownMenu.LinkItem href="/meet/settings" icon={GearSixIcon}>
						Settings
					</DropdownMenu.LinkItem>
					<DropdownMenu.Separator />
					<DropdownMenu.Item
						variant="danger"
						icon={SignOutIcon}
						disabled={signingOut}
						onClick={() => void signOut()}
					>
						Sign out
					</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu>

			<Dialog.Root open={searchOpen} onOpenChange={setSearchOpen}>
				<Dialog className="w-full max-w-lg p-4">
					<div className="flex items-center justify-between gap-3">
						<Dialog.Title className="text-base font-semibold text-aether-default">
							Search Aether Meet
						</Dialog.Title>
						<Dialog.Close
							render={(props) => (
								<Button
									{...props}
									variant="ghost"
									size="xs"
									aria-label="Close search"
								>
									Close
								</Button>
							)}
						/>
					</div>
					<div className="mt-3">
						<Input
							aria-label="Search pages and sections"
							placeholder="Search pages and sections"
							size="base"
							autoFocus
							value={searchQuery}
							onChange={(event) => setSearchQuery(event.target.value)}
							className="w-full"
						/>
					</div>
					<ul className="mt-3 flex max-h-72 flex-col gap-0.5 overflow-y-auto">
						{searchResults.map((item) => {
							const Icon = item.icon;
							return (
								<li key={item.key}>
									<button
										type="button"
										className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-aether-default outline-none hover:bg-aether-tint focus-visible:ring-2 focus-visible:ring-aether-brand"
										onClick={() => {
											closeSearch();
											void router.push(item.href);
										}}
									>
										<Icon
											className="size-4 shrink-0 text-aether-subtle"
											aria-hidden="true"
										/>
										<span className="flex-1 truncate">{item.label}</span>
									</button>
								</li>
							);
						})}
						{searchResults.length === 0 && (
							<li className="px-2 py-3">
								<Text variant="secondary" size="sm" as="p">
									No page or section matches this query.
								</Text>
							</li>
						)}
					</ul>
					<Text
						variant="secondary"
						size="xs"
						as="p"
						DANGEROUS_className="mt-3 leading-relaxed"
					>
						Search in messages, files and people is not available yet.
					</Text>
				</Dialog>
			</Dialog.Root>
		</header>
	);
}
