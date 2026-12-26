"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useComponentLabels } from "./localization.js";
import type { TeamActionContext, TeamActionResult } from "./team-admin-types.js";

export const defaultTeamActionLabels = {
  contextChanged: "The context changed. Review the current details before trying again.", failed: "The action could not be completed. Try again.",
};
export type TeamActionLabels = typeof defaultTeamActionLabels;
declare module "./localization.js" { interface KitMessageCatalog { teamAction: TeamActionLabels } }

export interface TeamActionState {
  pending: boolean;
  result: TeamActionResult | null;
  /** Returns null when cancelled, superseded or already running. */
  run: (operation: (context: TeamActionContext) => Promise<TeamActionResult>) => Promise<TeamActionResult | null>;
  cancel: () => void;
  reset: () => void;
}

/** UI cancellation cannot undo a committed host mutation. Reconcile with the host after cancellation. */
export function useTeamAction(contextKey: string, overrides?: Partial<TeamActionLabels>): TeamActionState {
  const labels = useComponentLabels("teamAction", defaultTeamActionLabels, overrides);
  const latestLabels = useRef(labels);
  latestLabels.current = labels;
  const changedContext: TeamActionResult = { status: "stale", message: labels.contextChanged };
  const [state, setState] = useState<{ key: string; pending: boolean; result: TeamActionResult | null; builtin?: "contextChanged" | "failed" }>({ key: contextKey, pending: false, result: null });
  const currentKey = useRef(contextKey);
  currentKey.current = contextKey;
  const request = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const lastKey = useRef(contextKey);
  useLayoutEffect(() => {
    if (lastKey.current === contextKey) return;
    lastKey.current = contextKey;
    request.current?.abort();
    request.current = null;
    setState(previous => previous.pending || previous.result
      ? { key: contextKey, pending: false, result: { status: "stale", message: latestLabels.current.contextChanged }, builtin: "contextChanged" }
      : { key: contextKey, pending: false, result: null });
  }, [contextKey]);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; request.current?.abort(); request.current = null; };
  }, []);

  const reset = useCallback(() => {
    request.current?.abort();
    request.current = null;
    setState({ key: currentKey.current, pending: false, result: null });
  }, []);

  const run = useCallback(async (operation: (context: TeamActionContext) => Promise<TeamActionResult>) => {
    if (!mounted.current || request.current || currentKey.current !== contextKey) return null;
    const controller = new AbortController();
    request.current = controller;
    setState({ key: contextKey, pending: true, result: null });
    let result: TeamActionResult;
    let builtin: "failed" | undefined;
    try {
      result = await operation({ signal: controller.signal, contextKey });
    } catch (error: unknown) {
      const message = error instanceof Error && error.message.trim() ? error.message : undefined;
      builtin = message === undefined ? "failed" : undefined;
      result = { status: "error", message: message ?? latestLabels.current.failed };
    }
    if (controller.signal.aborted || request.current !== controller || currentKey.current !== contextKey) return null;
    request.current = null;
    setState({ key: contextKey, pending: false, result, ...(builtin ? { builtin } : {}) });
    return result;
  }, [contextKey]);

  const current = state.key === contextKey;
  const result = state.builtin && state.result ? { ...state.result, message: labels[state.builtin] } : state.result;
  return { pending: current && state.pending, result: current ? result : state.pending || state.result ? changedContext : null, run, cancel: reset, reset };
}
