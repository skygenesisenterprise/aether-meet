import type { RouterOutputs } from "@/utils/api";

export type ChannelPostItem = RouterOutputs["post"]["list"]["items"][number];
export type ChannelReplyItem = ChannelPostItem["replies"][number];
export type ReactionSummary = ChannelPostItem["reactions"][number];
