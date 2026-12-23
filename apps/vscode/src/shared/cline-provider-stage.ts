import { type ClineProviderStage, clineProviderStageTitle } from "@cline/shared/browser"

export {
	CLINE_CREDIT_PURCHASES_ENDED,
	CLINE_PASS_CLOSED,
	type ClineProviderStage,
	clineProviderCapabilities,
	clineProviderStageNotice,
	clineProviderStageTitle,
	resolveClineProviderStage,
} from "@cline/shared/browser"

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
}

/** The end of every removed-provider message. The webview matches it to add "Open settings". */
export const CLINE_PROVIDER_REMOVED_GUIDANCE = "Choose another provider to continue. Your tasks and settings are not affected."

/** The chat row for a task blocked after removal, led by the PostHog title when one is set. */
export function clineProviderRemovedMessage(stage?: ClineProviderStage): string {
	return `${clineProviderStageTitle("removed", stage)}. ${CLINE_PROVIDER_REMOVED_GUIDANCE}`
}

/** The message without a PostHog title. */
export const CLINE_PROVIDER_REMOVED_MESSAGE = clineProviderRemovedMessage()
