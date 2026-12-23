import { toast } from "sonner";
import { api, type RouterOutputs } from "@/utils/api";
import * as React from "react";

export type PersonalPreferences = RouterOutputs["personalSettings"]["get"];
export type PersonalPreferencesPatch = Parameters<
	ReturnType<typeof api.personalSettings.update.useMutation>["mutate"]
>[0];

/**
 * Loads and updates the signed-in account's personal Meet preferences with
 * optimistic updates and rollback on error.
 */
export function usePersonalPreferences() {
	const utils = api.useUtils();
	const query = api.personalSettings.get.useQuery(undefined, {
		retry: false,
	});

	const mutation = api.personalSettings.update.useMutation();

	const updateSection = React.useCallback(
		<K extends keyof PersonalPreferences>(
			section: K,
			values: Partial<PersonalPreferences[K]>,
		) => {
			const snapshot = utils.personalSettings.get.getData();
			if (snapshot) {
				utils.personalSettings.get.setData(undefined, {
					...snapshot,
					[section]: { ...snapshot[section], ...values },
				});
			}
			const patch = { [section]: values } as unknown as PersonalPreferencesPatch;
			mutation.mutate(patch, {
				onError: (error) => {
					if (snapshot) {
						utils.personalSettings.get.setData(undefined, snapshot);
					}
					toast.error(
						error.message || "Could not save your preference.",
					);
				},
			});
		},
		[mutation, utils.personalSettings.get],
	);

	return {
		preferences: query.data,
		isLoading: query.isLoading,
		isError: query.isError,
		refetch: query.refetch,
		isSaving: mutation.isPending,
		updateSection,
	};
}
