import { Button, Empty } from "@aether-meet/react";
import { ArrowLeftIcon } from "@phosphor-icons/react";
import Head from "next/head";
import { useRouter } from "next/router";
import * as React from "react";
import { MeetPaneHeader } from "./meet-workspace";

interface MeetFeatureUnavailableProps {
	/** Page name, used in the document title and the empty state heading. */
	title: string;
	icon?: React.ReactNode;
	description?: string;
}

/**
 * Explicit empty state for a route whose feature is not implemented yet.
 * It never simulates data or an action that the API does not provide.
 */
export function MeetFeatureUnavailable({
	title,
	icon,
	description,
}: MeetFeatureUnavailableProps) {
	const router = useRouter();

	return (
		<>
			<Head>
				<title>{`${title} | Aether Meet`}</title>
			</Head>
			<div className="flex h-full flex-1 flex-col">
				<MeetPaneHeader title={title}>
					<Button
						variant="ghost"
						size="sm"
						icon={ArrowLeftIcon}
						className="w-auto"
						onClick={() => void router.push("/meet")}
					>
						Back to conversations
					</Button>
				</MeetPaneHeader>
				<div className="flex min-h-0 flex-1 items-center justify-center p-6">
					<Empty
						size="base"
						className="max-w-xl"
						icon={icon}
						title={`${title} is not available yet`}
						description={
							description ??
							"This area is ready for future Aether Meet features."
						}
					/>
				</div>
			</div>
		</>
	);
}
