export interface OnboardingProgress {
  version: 1;
  completedIds: readonly string[];
  tourStepId: string | null;
  tourCompleted: boolean;
  dismissed: boolean;
}

/** Stored IDs are advisory UI progress, never authorization or proof of server-side setup. */
export function normalizeOnboardingProgress(value: unknown, itemIds: readonly string[], stepIds: readonly string[]): OnboardingProgress {
  const empty: OnboardingProgress = { version: 1, completedIds: [], tourStepId: stepIds[0] ?? null, tourCompleted: false, dismissed: false };
  if (!value || typeof value !== "object" || !("version" in value) || value.version !== 1) return empty;
  const record = value as Record<string, unknown>;
  return {
    version: 1,
    completedIds: Array.isArray(record.completedIds) ? [...new Set(record.completedIds.filter((id): id is string => typeof id === "string" && itemIds.includes(id)))] : [],
    tourStepId: typeof record.tourStepId === "string" && stepIds.includes(record.tourStepId) ? record.tourStepId : empty.tourStepId,
    tourCompleted: record.tourCompleted === true,
    dismissed: record.dismissed === true,
  };
}
