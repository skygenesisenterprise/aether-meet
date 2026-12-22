import { createTRPCRouter } from "../api/trpc";
import { conversationRouter } from "./routers/conversation";
import { notificationRouter } from "./routers/notification";
import { objectStorageRouter } from "./routers/object-storage";
import { onboardingRouter } from "./routers/onboarding";
import { organizationRouter } from "./routers/organization";
import { auditLogRouter } from "./routers/proprietary/audit-log";
import { customRoleRouter } from "./routers/proprietary/custom-role";
import { scimRouter } from "./routers/proprietary/scim";
import { ssoRouter } from "./routers/proprietary/sso";
import { whitelabelingRouter } from "./routers/proprietary/whitelabeling";
import { settingsRouter } from "./routers/settings";
import { userRouter } from "./routers/user";

export const appRouter = createTRPCRouter({
	conversation: conversationRouter,
	organization: organizationRouter,
	onboarding: onboardingRouter,
	user: userRouter,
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
