import { describe, expect, it } from "vitest";
import {
	CLINE_PROVIDER_DISABLED_STAGE,
	CLINE_PROVIDER_REMOVED_GUIDANCE,
	ClineProviderRemovedError,
	clineProviderRemovedMessage,
	getClineProviderCapabilities,
	getClineProviderStage,
	getClineProviderStageNotice,
	isClineProviderRemoved,
} from "./cline-provider-stage";

describe("getClineProviderStage", () => {
	it("always disables Cline accounts in this build", () => {
		expect(getClineProviderStage()).toBe(CLINE_PROVIDER_DISABLED_STAGE);
		expect(getClineProviderCapabilities()).toMatchObject({
			canSignUp: false,
			canPurchase: false,
			canStartCloud: false,
			canUseClineProvider: false,
		});
	});
});

describe("isClineProviderRemoved", () => {
	it.each(["cline", "cline-pass"])("blocks only removed %s", (provider) => {
		expect(isClineProviderRemoved(provider, { stage: "warning" })).toBe(false);
		expect(isClineProviderRemoved(provider, { stage: "removed" })).toBe(true);
		expect(isClineProviderRemoved(provider)).toBe(true);
		expect(isClineProviderRemoved("anthropic", { stage: "removed" })).toBe(
			false,
		);
		expect(isClineProviderRemoved("anthropic")).toBe(false);
	});

	it("uses a typed error with the guidance", () => {
		const error = new ClineProviderRemovedError();
		expect(error).toBeInstanceOf(ClineProviderRemovedError);
		expect(error.message).toBe(
			"Cline accounts are not available in this build. Choose another provider with /settings or `cline auth` to continue. Your tasks and settings are not affected.",
		);
	});

	it("leads with the PostHog title when one is set", () => {
		const stage = {
			stage: "removed",
			announcement: {
				title: "Cline credits and ClinePass ended on May 1, 2027",
			},
		} as const;
		expect(clineProviderRemovedMessage(stage)).toBe(
			`Cline credits and ClinePass ended on May 1, 2027. ${CLINE_PROVIDER_REMOVED_GUIDANCE}`,
		);
		expect(new ClineProviderRemovedError(stage).message).toBe(
			clineProviderRemovedMessage(stage),
		);
	});
});

describe("getClineProviderStageNotice", () => {
	it("shows no ClinePass retirement notice", () => {
		expect(getClineProviderStageNotice("cline")).toBeUndefined();
		expect(
			getClineProviderStageNotice("cline-pass", { stage: "warning" }),
		).toBeUndefined();
		expect(getClineProviderStageNotice("anthropic")).toBeUndefined();
	});
});
