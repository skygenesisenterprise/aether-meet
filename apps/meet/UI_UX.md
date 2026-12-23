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
- Microsoft Support — Explore the Activity feed in Microsoft Teams and Manage
  notifications in Microsoft Teams (feed basics, quick filters, Mark all as
  read, General / Activity notification settings):
  https://support.microsoft.com/en-us/teams/notifications-settings/explore-the-activity-feed-in-microsoft-teams
  https://support.microsoft.com/en-us/teams/notifications-settings/manage-notifications-in-microsoft-teams
- Microsoft Learn — Send activity feed notifications to users in Microsoft Graph
  (notification components: avatar/app icon, title, timestamp, text preview,
  topic; per-app delivery preferences):
  https://learn.microsoft.com/en-us/graph/teams-send-activityfeednotifications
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
- Behavior: 48 px bar. Left: only the logo links to `/meet`. Center: search
  trigger (`Ctrl/Cmd+K`, `aria-keyshortcuts`). Right:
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

### Activity feed

- Reference: Teams desktop Activity feed (compact contextual sidebar, search
  and More options in the pane header, horizontal view filters, chronological
  borderless rows grouped by day, hover quick actions, notification settings
  dialog with General / Activity / Applications / Organisation).
- Behavior: `/meet/activity` keeps the global shell. The contextual sidebar
  (`meet-activity-sidebar.tsx`) owns the 7 server-backed event categories
  (All, Unread, Mentions, Replies, Reactions, Teams, Invitations) with icons and
  unread badge, a "Go to" shortcut menu (Meetings, Calendar, Files, Copilot,
  Apps) and the Notification settings entry. The pane header
  (`meet-activity-center.tsx`) is 48 px with the title, active organisation and
  unread status, debounced search (300 ms), a settings button and a More options
  menu (Mark all as read, Refresh, Notification settings). The horizontal view
  bar (`meet-activity-view-bar.tsx`) scopes the loaded timeline by All, Unread,
  Saved, Today, This week, Earlier plus a More filters overflow menu — no
  duplication of the sidebar categories. Rows (`meet-activity-row.tsx`) are
  full-width and dense: avatar with event icon overlay, actor + event/category
  metadata, linked title, one-line preview, relative time, unread left accent
  and quick actions revealed on hover/focus (or always on touch). Timeline
  sections use the same local day buckets (Today, Yesterday, This week,
  Earlier) as `meet-activity-utils.ts`, with sticky section headers.
- Notification settings (`meet-notification-settings-dialog.tsx`): native modal
  `<dialog>` opened via `?settings=notifications` from both the sidebar and the
  pane header. General exposes the persisted sound switch and honest channel
  statuses; Activity and Applications expose persisted per-category in-app
  switches; unconnected sources and Organisation policies are labelled without
  simulated controls.
- Accessibility: every action is a native button/link with an accessible name;
  view filters use `aria-pressed`; active category uses `aria-current="page"`;
  unread rows include a screen-reader "Unread:" prefix; timestamps use `<time>`
  with a full local `title`; hover actions appear on `focus-within`; the native
  modal dialog provides focus containment, Escape/light-dismiss and focus
  return; loading uses `role="status"`.
- Data: `activity.list` (cursor pagination, polling 8 s), `activity.unreadCount`
  (6 s), `activity.filters`, `activity.preferences` /
  `activity.updatePreferences`, and optimistic `markRead`, `markUnread`,
  `markAllRead`, `setSaved`, `setArchived` mutations with rollback. Saved and
  time-range view filters are applied to loaded items because the server API
  does not expose a saved filter or a local-day period filter.
- Limitation: no WebSocket/SSE push, no saved/archived list query, no push or
  email delivery, no organisation-level notification policy API. Events are
  currently published by chat/conversation, team and channel post services;
  meetings, calls, contacts and Copilot sources are marked not connected.

### Workspace, conversation view and empty states

- Reference: Teams conversation pane (header with title and tabs, grouped
  message timeline with date separators, composer at the bottom).
- Behavior: every workspace view starts with a 48 px header. `/meet` shows
  an explicit empty state: "first-use" when no conversation exists yet, or
  "no-selection" when conversations exist but none is selected by URL (URL
  stays `/meet`, no forced redirect). The empty state has no inline action
  button; new chats are started from the sidebar/header. `/meet/[chatId]`
  shows the real conversation:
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

### Teams and channels (`/meet/teams`)

- Reference: Microsoft Teams desktop teams/channels experience, mapped to
  Aether Meet tokens and `@aether-meet/react` only.
- Architecture: `/meet/teams`, `/meet/teams/[teamId]`,
  `/meet/teams/[teamId]/members`, `/meet/teams/[teamId]/settings` and
  `/meet/teams/[teamId]/channels/[channelId]` share the existing shell. The
  contextual sidebar replaces only the sidebar panel; header, rail, search,
  account menu and organization context stay mounted.
- Data model: PostgreSQL tables `teams`, `team_members`, `team_invitations`,
  `team_channels`, `channel_members`, `channel_posts`, `channel_replies`,
  `channel_reactions` (migration `drizzle/0002_teams.sql`). The legacy
  notification webhook table named `teams` is renamed to
  `notification_teams` in the same migration to free the domain name.
- Permissions: server-side team roles `owner`, `co-owner`, `member`, `guest`.
  The last owner cannot be demoted or removed. Co-owners manage regular
  members and channels; only owners delete teams. Guest access and
  private/shared channels are represented in the schema and policy but
  rejected as not available yet. Organization isolation is enforced by
  filtering every query on the active organization plus team membership.
- Sidebar (`meet-teams-sidebar.tsx`): header with New team, search, pending
  invitations (accept/decline), collapsible Your teams with team avatar,
  member count or unread badge, channels nested under the active team, and
  Discover (organization-visible teams only; private teams stay hidden).
- Team workspace (`meet-team-workspace.tsx`): compact header with avatar,
  name, visibility badge, truncated description, member count, New channel,
  Invite and overflow menu (Open team, Manage members, Create channel, Edit
  team, Leave, Delete with confirmation for owners). Tabs are Overview,
  Members, About and Settings (permission-gated). Overview lists channels and
  a member preview with an About aside; Members is functional; About lists
  team information; Settings is a separate route. Channel posts live in the
  channel workspace, not on the team page.
- Members (`meet-team-members.tsx`): add existing organization members, invite
  by email (must already belong to the organization), pending invitations
  with cancel, role changes and removal. Invitations are accepted or declined
  from the sidebar or teams page.
- Channel workspace (`meet-channel-workspace.tsx`): header with channel type
  and Primary badges, team link, overflow menu (Copy channel link, Edit
  channel, Set as primary, Delete with confirmation; primary channel cannot
  be deleted). Tabs are Posts and Files (Aether Drive placeholder).
- Channel feed (`meet-channel-feed.tsx`): compact "Start a post..." composer
  that expands on click (Publish disabled when empty, Enter to publish,
  Shift+Enter for a new line, Cancel), chronological paginated posts, day
  dividers, replies, emoji reactions, mentions parsed server-side, edit for
  authors and team managers, post menu with Copy link and confirmed deletion,
  polling refresh (4 s).
- Integrations: `packages/server/src/services/team-integrations.ts` defines
  the stable contracts for Aether Drive, Aether Calendar, Aether Meet
  Meetings and Aether Copilot; none is simulated.
- Events: `packages/server/src/services/team-events.ts` publishes
  `team.*`, `channel.*` and post/reply/reaction events through the existing
  `sendNotificationEvent` dispatcher. WebSocket subscriptions are not wired
  on the API server, so the UI polls like the conversation workspace.
- Accessibility/theme: semantic `aether-*` tokens only, keyboard-focusable
  rows and menus, skip link and landmarks inherited from the shell, tooltips
  not required for disabled items because states are explicit in the UI copy.
- Limitation: no visual browser pass was done in this environment. Private
  and shared channel management, guest access, attachments, editing history,
  WebSocket push and Office integrations are not operational yet.

### Conversation workspace redesign (`/meet`)

- **Neutral state (`/meet`)**: centered conversational home (`MeetConversationHome`) with a time-of-day greeting from the signed-in user, workspace badge, and an advanced composer. The composer has multiline auto-resize (`Textarea` autoResize), recipient selection through `conversation.people` with removable chips, workspace context switching through `useMeetAccount` organizations, Enter/Shift+Enter keyboard behavior, and creates a real conversation then sends the first message before navigating to `/meet/[id]`. Below: recent conversations from `conversation.list` (type badge Notes/Group/Chat, preview, time, unread dot) and an honest empty artifacts section ("Aether Drive is not connected yet").
- **Human conversation (`/meet/[id]`)**: contextual header with avatar, title, type badge, participant count, in-conversation search filtering, participant details dialog, overflow actions (reload, details, mark as read), disabled call buttons with explicit "not available yet" tooltips. Timeline shows day dividers, grouped authors, copy-on-hover message action, loading/error/empty/search-empty states. Composer keeps auto-resize, @mention insertion, emoji insertion menu, send button, Enter/Shift+Enter, and states clearly that attachments are not connected yet. Existing API calls (`conversation.messages`, `send`, `markRead`, `list`) are unchanged.
- **Copilot routes (`/meet/copilot`, `/meet/copilot/[conversationId]`, `/meet/copilot/projects/[projectId]`)**: prepared UI with `MeetCopilotWorkspace` and `MeetModelSelector`. The `copilot.status` tRPC router reports `available: false` with empty providers/tools/projects/artifacts because no AI runtime is connected. The selector renders "No AI provider configured" and never invents providers or models.
- **Navigation**: Chat sidebar adds a Copilot entry marked "Not connected" and a note that AI projects and agents are not available yet. the application rail keeps its existing order with a Copilot entry pointing to `/meet/copilot`.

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
