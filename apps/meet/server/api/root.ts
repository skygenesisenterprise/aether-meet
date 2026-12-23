import { createTRPCRouter } from "../api/trpc";
import { activityRouter } from "./routers/activity";
import { channelRouter } from "./routers/channel";
import { conversationRouter } from "./routers/conversation";
import { navigationRouter } from "./routers/navigation";
import { notificationRouter } from "./routers/notification";
import { objectStorageRouter } from "./routers/object-storage";
import { onboardingRouter } from "./routers/onboarding";
import { organizationRouter } from "./routers/organization";
import { personalSettingsRouter } from "./routers/personal-settings";
import { postRouter } from "./routers/post";
import { auditLogRouter } from "./routers/proprietary/audit-log";
import { customRoleRouter } from "./routers/proprietary/custom-role";
import { scimRouter } from "./routers/proprietary/scim";
import { ssoRouter } from "./routers/proprietary/sso";
import { whitelabelingRouter } from "./routers/proprietary/whitelabeling";
import { settingsRouter } from "./routers/settings";
import { teamRouter } from "./routers/team";
import { userRouter } from "./routers/user";

export const appRouter = createTRPCRouter({
	activity: activityRouter,
	team: teamRouter,
	channel: channelRouter,
	post: postRouter,
	conversation: conversationRouter,
	organization: organizationRouter,
	personalSettings: personalSettingsRouter,
	onboarding: onboardingRouter,
	user: userRouter,
	navigation: navigationRouter,
	notification: notificationRouter,
	objectStorage: objectStorageRouter,
	sso: ssoRouter,
	scim: scimRouter,
	whitelabeling: whitelabelingRouter,
	customRole: customRoleRouter,
	auditLog: auditLogRouter,
	settings: settingsRouter,
});

export type AppRouter = typeof appRouter;
