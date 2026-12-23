import {
	type ClineProviderStage,
	clineProviderCapabilities,
	clineProviderStageTitle,
	isClineProvider,
} from "@cline/shared";
import type { CliMigrationNotice } from "../kanban-migration/notice";

export {
	type ClineProviderStage,
	clineProviderCapabilities,
	resolveClineProviderStage,
} from "@cline/shared";

/**
 * This build does not offer Cline accounts: no Cline sign-up, sign-in, credits,
 * ClinePass or Cline provider. Every Cline-provider gate reads this fixed
 * "removed" stage instead of the remote feature flag, so only bring-your-own-key
 * providers (Anthropic, OpenAI, OpenRouter, ...) are offered.
 */
export const CLINE_PROVIDER_DISABLED_STAGE: ClineProviderStage = {
	stage: "removed",
	announcement: {
		title: "Cline accounts are not available in this build",
		message:
			"Choose another provider, such as Anthropic, OpenAI or OpenRouter, with your own API key to continue. Your tasks and settings are not affected.",
	},
};

export function getClineProviderStage(
	_service?: unknown,
): ClineProviderStage | undefined {
	// Cline accounts and the Cline provider are disabled in this build, whatever the remote flag says.
	return CLINE_PROVIDER_DISABLED_STAGE;
}

/** Capabilities for the cached CLI stage; see clineProviderCapabilities. */
export function getClineProviderCapabilities(stage = getClineProviderStage()) {
	return clineProviderCapabilities(stage);
}

/** The CLI's one way to say where to switch providers. */
export const CHOOSE_ANOTHER_PROVIDER =
	"Choose another provider with /settings or `cline auth`";

/** The end of every removed-provider message; the TUI matches on it. */
export const CLINE_PROVIDER_REMOVED_GUIDANCE = `${CHOOSE_ANOTHER_PROVIDER} to continue. Your tasks and settings are not affected.`;

/** Led by the PostHog title when one is set, so it names the notice's date. */
export function clineProviderRemovedMessage(
	stage = getClineProviderStage(),
): string {
	return `${clineProviderStageTitle("removed", stage)}. ${CLINE_PROVIDER_REMOVED_GUIDANCE}`;
}

export class ClineProviderRemovedError extends Error {
	constructor(stage = getClineProviderStage()) {
		super(clineProviderRemovedMessage(stage));
		this.name = "ClineProviderRemovedError";
	}
}

/** True once the provider stage reaches "removed" and the provider is Cline-managed. */
export function isClineProviderRemoved(
	providerId: string | undefined,
	stage = getClineProviderStage(),
): boolean {
	return (
		!clineProviderCapabilities(stage).canUseClineProvider &&
		isClineProvider(providerId ?? "")
	);
}

export function assertClineProviderAvailable(
	providerId: string | undefined,
): void {
	if (isClineProviderRemoved(providerId)) {
		throw new ClineProviderRemovedError();
	}
}

/**
 * The ClinePass retirement notice is not shown in this build: Cline accounts are
 * disabled outright, and a task on a Cline provider stops with
 * clineProviderRemovedMessage, which says how to pick another provider.
 */
export function getClineProviderStageNotice(
	_providerId: string,
	_stage = getClineProviderStage(),
): CliMigrationNotice | undefined {
	return undefined;
}
