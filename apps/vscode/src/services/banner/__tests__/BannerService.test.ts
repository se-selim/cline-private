/**
 * Tests for BannerService
 * Tests API fetching, caching, auth updates, and rate limit backoff
 */

import { afterEach, beforeEach, describe, it } from "bun:test"
import { expect } from "chai"
import * as sinon from "sinon"
import { ClineEnv, Environment } from "@/config"
import { Controller } from "@/core/controller"
import { StateManager } from "@/core/storage/StateManager"
import { HostRegistryInfo } from "@/registry"
import { AuthService } from "@/services/auth/AuthService"
import { getFeatureFlagsService } from "@/services/feature-flags"
import { mockFetchForTesting } from "@/shared/net"
import { FeatureFlag } from "@/shared/services/feature-flags/feature-flags"
import { Logger } from "@/shared/services/Logger"
import { BannerService } from "../BannerService"

describe("BannerService", () => {
	let sandbox: sinon.SinonSandbox
	let mockFetch: sinon.SinonStub
	let token: string | null = "fake-token"

	// Default mock state manager configuration
	let mockStateManagerConfig: {
		apiConfiguration: Record<string, unknown>
		mode: string | undefined
		dismissedBanners: Array<{ bannerId: string; dismissedAt: number }>
	}

	let mockedPostStateToWebview: sinon.SinonStub
	let mockController: Controller
	let flagPayloadStub: sinon.SinonStub

	beforeEach(() => {
		sandbox = sinon.createSandbox()

		mockedPostStateToWebview = sandbox.stub().resolves(undefined)
		mockController = {
			postStateToWebview: mockedPostStateToWebview,
		} as any

		sandbox.stub(Logger, "log")
		sandbox.stub(Logger, "error")

		// Mock feature flag service to enable remote banners
		sandbox.stub(getFeatureFlagsService(), "getBooleanFlagEnabled").returns(true)
		flagPayloadStub = sandbox
			.stub(getFeatureFlagsService(), "getFlagPayload")
			.callsFake((flag: FeatureFlag) =>
				flag === FeatureFlag.EXTENSION_REMOTE_BANNERS_TTL ? 24 * 60 * 60 * 1000 : undefined,
			)

		// Default state manager configuration
		mockStateManagerConfig = {
			apiConfiguration: {},
			mode: undefined,
			dismissedBanners: [],
		}

		// Mock StateManager.get() to return our mock
		sandbox.stub(StateManager, "get").returns({
			getApiConfiguration: () => mockStateManagerConfig.apiConfiguration,
			getGlobalSettingsKey: (key: string) => (key === "mode" ? mockStateManagerConfig.mode : undefined),
			getGlobalStateKey: (key: string) => (key === "dismissedBanners" ? mockStateManagerConfig.dismissedBanners : []),
			setGlobalState: (key: string, value: unknown) => {
				if (key === "dismissedBanners") {
					mockStateManagerConfig.dismissedBanners = value as Array<{ bannerId: string; dismissedAt: number }>
				}
			},
		} as unknown as StateManager)

		// Mock HostRegistryInfo.get() to return mock host info
		sandbox.stub(HostRegistryInfo, "get").returns({
			extensionVersion: "1.0.0",
			platform: "darwin",
			os: "darwin",
			ide: "vscode",
			distinctId: "test-distinct-id",
		})

		// Mock ClineEnv.config() to return a valid config
		sandbox.stub(ClineEnv, "config").returns({
			environment: Environment.production,
			appBaseUrl: "https://app.cline-mock.bot",
			apiBaseUrl: "https://api.cline-mock.bot",
			mcpBaseUrl: "https://api.cline-mock.bot/v1/mcp",
		})

		const authService = AuthService.getInstance()
		token = "fake-token"
		sandbox.replace(authService, "getAuthToken", () => Promise.resolve(token))

		// Create mock fetch
		mockFetch = sandbox.stub()

		// Reset singleton
		BannerService.reset()
	})

	afterEach(() => {
		BannerService.reset()
		sandbox.restore()
	})

	// Private build: the banner service never talks to Cline.
	it("never fetches banners", async () => {
		mockFetch.resolves({ ok: true, status: 200, json: async () => ({ data: { items: [] } }) })

		await mockFetchForTesting(mockFetch, async () => {
			const bannerService = BannerService.initialize(mockController)
			bannerService.getActiveBanners()
			bannerService.getWelcomeBanners()
			await bannerService.drainForTesting()

			expect(mockFetch.called).to.be.false
			expect(bannerService.getActiveBanners()).to.have.lengthOf(0)
		})
	})

	it("never sends banner dismiss events", async () => {
		await mockFetchForTesting(mockFetch, async () => {
			const bannerService = BannerService.initialize(mockController)
			await bannerService.sendBannerEvent("bnr_test", "dismiss")
			await bannerService.dismissBanner("bnr_test")

			expect(mockFetch.called).to.be.false
			expect(mockStateManagerConfig.dismissedBanners.map((b) => b.bannerId)).to.include("bnr_test")
		})
	})
})
