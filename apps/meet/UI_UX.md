# Aether Meet — UI/UX decisions (`/meet` interface)

This document records the UI/UX decisions for the `/meet` interface.
Microsoft Teams Desktop is the functional and structural reference.
Microsoft Teams is not a visual reference: the palette, typography and brand
elements stay those of Aether Meet, defined by `@aether-meet/react`.

## References studied

- Microsoft Learn — Designing a Teams app (overview and principles):
  https://learn.microsoft.com/en-us/microsoftteams/platform/concepts/design/design-teams-app-overview
- Microsoft Learn — Teams app design system (4 px grid, avatars, icons, type,
  colors, shape and elevation, copy):
  https://learn.microsoft.com/en-us/microsoftteams/platform/concepts/design/design-teams-app-fundamentals
- Microsoft Support — New chat and channels experience (combined view,
  favorites, chats, teams and channels, collapsible sections, filters, quick
  views, conversation details):
  https://support.microsoft.com/en-us/teams/teams-channels/explore-the-new-chat-and-channels-experience-in-microsoft-teams
- Fluent 2 and WAI-ARIA Authoring Practices: ergonomic and accessibility
  references only. No external UI library is installed.

## Graphical source of truth

`packages/react` (`@aether-meet/react`) is the graphical source of truth.
The `/meet` interface uses its components and tokens first:

- Shell: `Sidebar.Provider`, `Sidebar`, `Sidebar.Header`, `Sidebar.Content`,
  `Sidebar.ResizeHandle`, `useSidebar`, `LinkProvider`
- Controls: `Button`, `Input`, `Text`, `Empty`, `Banner`, `Badge`, `Loader`,
  `SkeletonLine`, `Tooltip`, `TooltipProvider`, `DropdownMenu`, `Dialog`,
  `Collapsible`, `AetherMeetLogo`, `cn`
- Icons come from `@phosphor-icons/react`, already present in the app.
- Surfaces use `aether-*` tokens only. Light and dark themes come from the
  same tokens; no second color system is added.

## Patterns

### Persistent application shell

- Reference: Teams desktop client structure (rail, contextual sidebar,
  workspace).
- Behavior: `MeetAppShell` is mounted by `getMeetLayout` on every `/meet`
  page. Route changes replace only the workspace; the header, rail and sidebar
  stay mounted. A skip link moves focus to `<main id="meet-main">`.
- Local components: `meet-app-shell.tsx`, `meet-layout.tsx`, `meet-workspace.tsx`.
- Accessibility: skip link, one `<main>` landmark, one
  `<nav aria-label="Main navigation">`; panels scroll independently; the page
  itself does not scroll on desktop.
- Limitation: `/meet` and `/meet/[chatId]` show real workspace content.
  Static `/meet/*` routes show an explicit unavailable state.

### Global application header

- Reference: Teams top bar (name, centered search, options menu, account).
- Behavior: 48 px bar. Left: only the text "Aether Meet" (no logo) links to
  `/meet`. Center: search trigger (`Ctrl/Cmd+K`, `aria-keyshortcuts`). Right:
  a More options menu (Settings, switch light/dark theme) and the account menu
  (profile, organization switcher with loading/error/retry states, presence,
  Settings, Sign out).
- Local components: `meet-header.tsx`, `meet-account-provider.tsx`.
- Accessibility: native buttons/links with labels; Radix menus restore focus;
  dialog traps focus and closes on Escape.
- Limitation: global search filters navigation entries only. Message, file and
  people search are not available yet. An additional account item is disabled
  and labelled "(coming soon)".

### Vertical application rail

- Reference: Teams app bar with icon and label under it.
- Behavior: 76 px rail. Primary sections at the top, separator, Settings at the
  bottom. Each entry shows an icon and a full label (for example "Chat" for
  Conversations, "Calendar" and "Meetings"). Labels never truncate: the rail
  is wide enough and labels use `whitespace-nowrap`. The active entry uses a
  brand color, a tinted icon tile, a left indicator bar and `aria-current="page"`.
  `/meet/<chatId>` keeps the Chat entry active.
- Local components: `meet-app-rail.tsx`, `meet-navigation.ts`.
- Accessibility: visible label + `aria-label` + library `Tooltip`; focus ring
  from design tokens; rail scrolls independently if the viewport is short.
- Limitation: sections other than Conversations lead to unavailable states.

### Contextual navigation sidebar

- Reference: Teams chat list (Favorites / Chats / Teams and channels
  sections, filter pills, compact rows, header icon actions).
- Behavior: library `Sidebar` with resizing (240–420 px), recessed background
  and white selected row. On `/meet` and `/meet/<chatId>` it shows the real
  conversation list from `conversation.list` (polled every 4 s): header
  "Chat" with More menu (New chat, Refresh chats), Search and New chat icon
  buttons; always-visible filter pills (All, Unread, Chats, Groups);
  collapsible library `Collapsible` sections **Favorites**, **Chats** and
  **Teams and channels**. Favorites and Chats show empty helper text when
  needed. Teams and channels shows an honest "not available yet" state until
  the backend provides teams/channels. Rows show avatar, title, pin mark and
  unread dot, with a hover/focus menu (Open conversation, Pin/Unpin, Mark as
  read; Mute disabled as coming soon). States: loading skeleton, error banner
  with Retry, empty section helper texts, no search/filter results. New chats
  are started from the header New chat icon only. Other routes show a compact
  section header and unavailable state.
- Local component: `meet-sidebar.tsx`, `meet-new-chat-dialog.tsx`.
- Accessibility: header buttons have `aria-label` and `aria-pressed`; filters
  use `aria-pressed`; loading uses `role="status"`; active row uses
  `aria-current="page"`; collapsible triggers are native buttons with expanded
  state; row menu button has an accessible name; resize handle is provided by
  the library; mobile toggle is in `MeetWorkspace`.
- Data: `conversation.list`, `conversation.create`, `conversation.setFavorite`
  and `conversation.markRead` tRPC procedures backed by PostgreSQL tables
  `conversation`, `conversation_member`, `message`
  (`packages/server/src/db/schema/chat.ts`, migration
  `drizzle/0001_conversations.sql`).
- Limitation: refresh is polling (4 s for the list, 3 s for messages), not a
  WebSocket push. Teams/channels are not implemented yet; only chat and group
  conversations exist.

### Workspace, conversation view and empty states

- Reference: Teams conversation pane (header with title and tabs, grouped
  message timeline with date separators, composer at the bottom).
- Behavior: every workspace view starts with a 48 px header. `/meet` shows
  the latest real conversation inline in the Teams chat layout (URL stays
  `/meet`, no forced redirect) or a welcome `Empty` state with a working
  "New chat" action when there is no conversation. `/meet/[chatId]` shows the
  real conversation:
  - header with avatar, computed title, active "Chat" tab, disabled "Shared"
    tab, disabled "Meet now" button, member count with names tooltip and
    actions menu (Reload messages, Mark as read);
  - message timeline polled every 3 s, consecutive messages grouped by author
    (5-minute window), centered day/time divider (for example
    "Today, 1:00 PM"), author name above the first bubble, own messages
    right-aligned in brand-tint bubbles, and an explicit empty conversation
    state;
  - single-row composer (`Textarea`, auto-resize) with inline toolbar
    (formatting, emoji, GIF, attachments, more — honest disabled tooltips)
    and Send button; Enter to send, Shift+Enter for a new line;
  - loading, error with Retry, and Conversation not found states.
  Every other `/meet/*` feature page keeps its header with a "Back to
  conversations" action and an explicit `Empty` state named after the page.
- Local components: `meet-workspace.tsx`, `meet-conversation.tsx`,
  `meet-feature-unavailable.tsx`, `meet-format.ts`.
- Accessibility: one visible `h1` per page; composer has `aria-label`;
  disabled actions are explained by tooltips; message list is a scrollable
  region; focus stays in the composer after sending.
- Limitation: no attachments, reactions, mentions, threads, typing
  indicators, read receipts or edit/delete actions yet. Files, calls and
  meetings are not available.

### Account and organization switching

- Reference: Teams account and organization switchers.
- Behavior: identity comes from the existing Better Auth session
  (`authClient.useSession`). The organization list comes from the existing
  `organization.all` tRPC query. Switching calls
  `authClient.organization.setActive`, refetches the session, invalidates all
  cached tRPC queries (`api.useUtils().invalidate()`) and shows a toast.
  Presence is a local preference only. Authorization stays server-side. The
  email domain is never used to infer access.
- Local component: `meet-account-provider.tsx`, menu in `meet-header.tsx`.
- Accessibility: organization list uses `DropdownMenu.RadioGroup` with a
  selected indicator; sign out uses the danger variant.
- Limitation: presence is not sent to a server. Multi-account switching is not
  implemented.

### Responsive navigation

- Reference: Teams mobile navigation drawer.
- Behavior: library `Sidebar.Provider` with `contained` and
  `collapsible="offcanvas"`. On mobile, `MeetWorkspace` shows a compact bar
  with an accessible open/close button.
- Local components: `meet-app-shell.tsx`, `meet-workspace.tsx`.
- Accessibility: toggle has a dynamic `aria-label`; sidebar overlays the
  workspace on small screens.
- Limitation: checked by type check and dev compile only. No visual browser
  pass has been done.

### Authentication guard and route protection

- Reference: no direct Teams equivalent; follows existing project auth.
- Behavior: `requireMeetSession` (`meet-require-session.ts`, server only)
  calls `validateRequest` in `getServerSideProps` and redirects anonymous
  visitors to `/login`. It does not force organization creation. The client
  provider also redirects when the session expires while the shell is mounted.
- Limitation: `/create-account` is offered by the existing onboarding flow,
  not by the shell guard. The guard module is kept separate from the client
  layout so Next/Turbopack does not bundle server auth code (database, bcrypt)
  into the browser bundle.

## States coverage (`/meet` first phase)

| State | Where it exists today |
| --- | --- |
| Default, hover, focus, active, selected, disabled | Rail links, header buttons, filters, menus, library components |
| Loading | Organization list, conversations sidebar skeleton |
| Empty | `/meet`, sidebar conversations, every `/meet/*` unavailable page |
| Error | Organization list with Retry; conversations sidebar error prop with Retry |
| Unread | Branded row + badge in `ConversationRow` when data exists |
| Permission denied | Server-side guard; no per-feature permission UI yet |
| Offline / reconnecting | Not implemented — no realtime transport exists in this phase |

## Next phase notes

- A messaging data layer can fill `MeetConversationSummary[]`, then add
  message timeline, grouping, date/unread separators, composer, replies,
  reactions, mentions, threads, typing, attachments and conversation details
  inside the same shell.
- Feature permission UI should read server responses; do not infer access
  client-side.
