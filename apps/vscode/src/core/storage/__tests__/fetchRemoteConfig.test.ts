import { afterEach, beforeEach, describe, it, mock } from "bun:test"
import * as actualDiskStorage from "@core/storage/disk"
import * as actualRemoteConfigUtils from "@core/storage/remote-config/utils"
import * as assert from "assert"
import sinon from "sinon"
import { ClineAccountService } from "@/services/account/ClineAccountService"
import { AuthService } from "@/services/auth/AuthService"

// bun loads real ESM, so sinon cannot stub the `@core/storage/disk` and
// `@core/storage/remote-config/utils` namespace exports ("ES Modules cannot be
// stubbed"). Inject module-level sinon stubs via mock.module so the full sinon
// stub API keeps working. `AuthService`/`ClineAccountService` statics and the
// `accountService` instance method are still sinon-stubbed directly below.
const isRemoteConfigEnabledStub: sinon.SinonStub = sinon.stub()
const applyRemoteConfigStub: sinon.SinonStub = sinon.stub()
const clearRemoteConfigStub: sinon.SinonStub = sinon.stub()
const writeRemoteConfigToCacheStub: sinon.SinonStub = sinon.stub()
const readRemoteConfigFromCacheStub: sinon.SinonStub = sinon.stub()
const deleteRemoteConfigFromCacheStub: sinon.SinonStub = sinon.stub()
const diskMock = () => ({
	...actualDiskStorage,
	writeRemoteConfigToCache: writeRemoteConfigToCacheStub,
	readRemoteConfigFromCache: readRemoteConfigFromCacheStub,
	deleteRemoteConfigFromCache: deleteRemoteConfigFromCacheStub,
})
const utilsMock = () => ({
	...actualRemoteConfigUtils,
	isRemoteConfigEnabled: isRemoteConfigEnabledStub,
	applyRemoteConfig: applyRemoteConfigStub,
	clearRemoteConfig: clearRemoteConfigStub,
})
// Register both the alias form (this test's imports) and the relative form the
// SUT (remote-config/fetch.ts) uses, since bun's mock.module matches specifiers.
mock.module("@core/storage/disk", diskMock)
mock.module("@/core/storage/disk", diskMock)
mock.module("../disk", diskMock)
mock.module("@core/storage/remote-config/utils", utilsMock)
mock.module("@/core/storage/remote-config/utils", utilsMock)
mock.module("./utils", utilsMock)

import * as remoteConfigFetch from "@core/storage/remote-config/fetch"

describe("fetchRemoteConfig", () => {
	let sandbox: sinon.SinonSandbox
	let accountService: ClineAccountService
	let authServiceStub: Partial<AuthService>
	let fetchUserRemoteConfigStub: sinon.SinonStub

	beforeEach(() => {
		sandbox = sinon.createSandbox()
		authServiceStub = {}
		sandbox.stub(AuthService, "getInstance").returns(authServiceStub as AuthService)
		accountService = new ClineAccountService()
		sandbox.stub(ClineAccountService, "getInstance").returns(accountService)
		fetchUserRemoteConfigStub = sandbox.stub(accountService, "fetchUserRemoteConfig")

		// Reset and (re)configure the module-level sinon stubs injected above.
		isRemoteConfigEnabledStub.reset()
		applyRemoteConfigStub.reset()
		clearRemoteConfigStub.reset()
		writeRemoteConfigToCacheStub.reset()
		readRemoteConfigFromCacheStub.reset()
		deleteRemoteConfigFromCacheStub.reset()
		isRemoteConfigEnabledStub.returns(true)
		applyRemoteConfigStub.resolves()
		writeRemoteConfigToCacheStub.resolves()
		readRemoteConfigFromCacheStub.resolves({ version: "v1" })
		deleteRemoteConfigFromCacheStub.resolves()
	})

	afterEach(() => {
		sandbox.restore()
	})

	// Private build: organization remote config is never fetched from Cline.
	it("never asks Cline for remote config", async () => {
		Object.assign(authServiceStub, { getActiveOrganizationId: () => "org-current" })
		fetchUserRemoteConfigStub.resolves({ organizationId: "org-target", value: '{"version":"v1"}' })

		await remoteConfigFetch.fetchRemoteConfig({} as any)

		assert.strictEqual(fetchUserRemoteConfigStub.called, false)
		assert.strictEqual(applyRemoteConfigStub.called, false)
	})
})
