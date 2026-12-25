import { n as _objectSpread2, t as _asyncToGenerator } from "./asyncToGenerator-CE9zIWF7.js";
import { a as _classPrivateMethodInitSpec, i as _classPrivateFieldInitSpec, n as _classPrivateFieldGet2, r as _assertClassBrand, t as _classPrivateFieldSet2 } from "./classPrivateFieldSet2-bZLHBa9R.js";
// node_modules/keycloak-js/lib/keycloak-dpop.js
/**
* @import { DPoPState, DPoPSignatureProviderOptions } from "./keycloak-dpop.ts"
*/
/** @enum {string} */
var BrowserSignatureAlgs = {
	ES256: "ES256",
	ES384: "ES384",
	ES512: "ES512",
	EdDSA: "EdDSA"
};
var DB_VERSION = 1;
var STORE_NAME = "main";
var STATE_KEY = "dpopState";
var MAX_NONCE_LENGTH = 512;
var VALID_NONCE_PATTERN = /^[\x21-\x7E]+$/;
/**
* @param {string} nonce
* @returns {boolean}
*/
function isValidNonce(nonce) {
	return typeof nonce === "string" && nonce.length > 0 && nonce.length <= MAX_NONCE_LENGTH && VALID_NONCE_PATTERN.test(nonce);
}
/**
* @param {string} nonce
* @throws {Error} If nonce fails validation
*/
function assertValidNonce(nonce) {
	if (typeof nonce !== "string" || nonce.length === 0) throw new Error("DPoP nonce must be a non-empty string");
	if (nonce.length > MAX_NONCE_LENGTH) throw new Error(`DPoP nonce exceeds maximum length of ${MAX_NONCE_LENGTH} characters`);
	if (!VALID_NONCE_PATTERN.test(nonce)) throw new Error("DPoP nonce contains invalid characters");
}
/**
* @param {string} value
* @returns {Promise<string>}
*/
function hashPrefix(_x) {
	return _hashPrefix.apply(this, arguments);
}
function _hashPrefix() {
	_hashPrefix = _asyncToGenerator(function* (value) {
		const data = new TextEncoder().encode(value);
		const hashBuffer = yield crypto.subtle.digest("SHA-256", data);
		return Array.from(new Uint8Array(hashBuffer).slice(0, 8)).map((b) => b.toString(16).padStart(2, "0")).join("");
	});
	return _hashPrefix.apply(this, arguments);
}
/** @type {Record<string, EcKeyGenParams | AlgorithmIdentifier>} */
var KEY_GEN_PARAMS = {
	ES256: {
		name: "ECDSA",
		namedCurve: "P-256"
	},
	ES384: {
		name: "ECDSA",
		namedCurve: "P-384"
	},
	ES512: {
		name: "ECDSA",
		namedCurve: "P-521"
	},
	EdDSA: { name: "Ed25519" }
};
/** @type {Record<string, EcdsaParams | AlgorithmIdentifier>} */
var SIGN_PARAMS = {
	ES256: {
		name: "ECDSA",
		hash: "SHA-256"
	},
	ES384: {
		name: "ECDSA",
		hash: "SHA-384"
	},
	ES512: {
		name: "ECDSA",
		hash: "SHA-512"
	},
	EdDSA: { name: "Ed25519" }
};
/** Fallback order when EdDSA is unsupported */
var ECDSA_FALLBACK_ORDER = [
	BrowserSignatureAlgs.ES256,
	BrowserSignatureAlgs.ES384,
	BrowserSignatureAlgs.ES512
];
/**
* Creates a safe database name from issuer and clientId.
* Uses SHA-256 hash of both issuer and clientId to avoid special characters
* and prevent injection attacks via malicious clientId values.
* @param {string} issuer - The authorization server issuer URL
* @param {string} clientId - The OIDC client identifier
* @returns {Promise<string>} A sanitized database name
*/
function createDbName(_x2, _x3) {
	return _createDbName.apply(this, arguments);
}
function _createDbName() {
	_createDbName = _asyncToGenerator(function* (issuer, clientId) {
		const [issuerHash, clientHash] = yield Promise.all([hashPrefix(issuer), hashPrefix(clientId)]);
		return `dpop:${issuerHash}:${clientHash}`;
	});
	return _createDbName.apply(this, arguments);
}
var _dbName = /* @__PURE__ */ new WeakMap();
var _db = /* @__PURE__ */ new WeakMap();
var _useMemoryFallback = /* @__PURE__ */ new WeakMap();
var _memoryStore = /* @__PURE__ */ new WeakMap();
var _issuer = /* @__PURE__ */ new WeakMap();
var _clientId = /* @__PURE__ */ new WeakMap();
var _strictStorage = /* @__PURE__ */ new WeakMap();
var _DPoPStoreManager_brand = /* @__PURE__ */ new WeakSet();
/**
* Manages persistent storage of DPoP key pairs and nonces in IndexedDB.
* Falls back to in-memory storage when IndexedDB is unavailable.
*
* Database is named using a hash of the issuer URL + clientId to ensure
* isolation between different authorization servers.
*
* @see https://datatracker.ietf.org/doc/html/rfc9449
*/
var DPoPStoreManager = class {
	/**
	* @param {string} issuer - The authorization server issuer URL
	* @param {string} clientId - The OIDC client identifier
	* @param {boolean} [strictStorage=false] - If true, throws error when IndexedDB is unavailable instead of falling back to memory
	*/
	constructor(issuer, clientId, strictStorage = false) {
		_classPrivateMethodInitSpec(this, _DPoPStoreManager_brand);
		_classPrivateFieldInitSpec(this, _dbName, "");
		_classPrivateFieldInitSpec(this, _db, null);
		_classPrivateFieldInitSpec(this, _useMemoryFallback, false);
		_classPrivateFieldInitSpec(this, _memoryStore, void 0);
		_classPrivateFieldInitSpec(this, _issuer, void 0);
		_classPrivateFieldInitSpec(this, _clientId, void 0);
		_classPrivateFieldInitSpec(this, _strictStorage, void 0);
		_classPrivateFieldSet2(_issuer, this, issuer);
		_classPrivateFieldSet2(_clientId, this, clientId);
		_classPrivateFieldSet2(_strictStorage, this, strictStorage);
	}
	/**
	* Initialize the store manager. Must be called before other operations.
	* @returns {Promise<DPoPStoreManager>}
	*/
	init() {
		var _this = this;
		return _asyncToGenerator(function* () {
			if (_classPrivateFieldGet2(_db, _this) || _classPrivateFieldGet2(_useMemoryFallback, _this)) return _this;
			try {
				_classPrivateFieldSet2(_dbName, _this, yield createDbName(_classPrivateFieldGet2(_issuer, _this), _classPrivateFieldGet2(_clientId, _this)));
				_classPrivateFieldSet2(_db, _this, yield _assertClassBrand(_DPoPStoreManager_brand, _this, _openDatabase).call(_this));
			} catch (error) {
				if (_classPrivateFieldGet2(_strictStorage, _this)) throw new Error("DPoP requires IndexedDB for secure key storage, but it is unavailable.", { cause: error });
				console.warn("[KEYCLOAK] IndexedDB unavailable, falling back to in-memory storage:", error);
				_classPrivateFieldSet2(_useMemoryFallback, _this, true);
			}
			return _this;
		})();
	}
	/**
	* Retrieve the stored key pair and nonce.
	* @returns {Promise<DPoPState | undefined>}
	*/
	get() {
		var _this2 = this;
		return _asyncToGenerator(function* () {
			if (_classPrivateFieldGet2(_useMemoryFallback, _this2)) return _classPrivateFieldGet2(_memoryStore, _this2);
			if (!_classPrivateFieldGet2(_db, _this2)) throw new Error("DPoPStoreManager not initialized. Call init() first.");
			return new Promise((resolve, reject) => {
				const request = _classPrivateFieldGet2(_db, _this2).transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(STATE_KEY);
				request.onerror = () => {
					reject(request.error);
				};
				request.onsuccess = () => {
					resolve(request.result);
				};
			});
		})();
	}
	/**
	* Store or overwrite the key pair and optional nonce.
	* @param {DPoPState} state - The state to store
	* @returns {Promise<void>}
	*/
	set(state) {
		var _this3 = this;
		return _asyncToGenerator(function* () {
			if (_classPrivateFieldGet2(_useMemoryFallback, _this3)) {
				_classPrivateFieldSet2(_memoryStore, _this3, state);
				return;
			}
			if (!_classPrivateFieldGet2(_db, _this3)) throw new Error("DPoPStoreManager not initialized. Call init() first.");
			return new Promise((resolve, reject) => {
				const request = _classPrivateFieldGet2(_db, _this3).transaction(STORE_NAME, "readwrite").objectStore(STORE_NAME).put(state, STATE_KEY);
				request.onerror = () => {
					reject(request.error);
				};
				request.onsuccess = () => {
					resolve();
				};
			});
		})();
	}
	/**
	* Delete all stored data. Called on logout.
	* @returns {Promise<void>}
	*/
	flush() {
		var _this4 = this;
		return _asyncToGenerator(function* () {
			if (_classPrivateFieldGet2(_useMemoryFallback, _this4)) {
				_classPrivateFieldSet2(_memoryStore, _this4, void 0);
				return;
			}
			if (!_classPrivateFieldGet2(_db, _this4)) throw new Error("DPoPStoreManager not initialized. Call init() first.");
			return new Promise((resolve, reject) => {
				const request = _classPrivateFieldGet2(_db, _this4).transaction(STORE_NAME, "readwrite").objectStore(STORE_NAME).delete(STATE_KEY);
				request.onerror = () => {
					reject(request.error);
				};
				request.onsuccess = () => {
					resolve();
				};
			});
		})();
	}
	/**
	* Update only the nonce while preserving existing keys.
	* Convenience method for handling DPoP-Nonce header responses.
	* @param {string} nonce - The new nonce from the authorization server
	* @returns {Promise<void>}
	* @throws {Error} If nonce fails validation
	*/
	updateNonce(nonce) {
		var _this5 = this;
		return _asyncToGenerator(function* () {
			assertValidNonce(nonce);
			const state = yield _this5.get();
			if (state) {
				state.nonce = nonce;
				yield _this5.set(state);
			}
		})();
	}
	/**
	* Close the database connection.
	*/
	close() {
		if (_classPrivateFieldGet2(_db, this)) {
			_classPrivateFieldGet2(_db, this).close();
			_classPrivateFieldSet2(_db, this, null);
		}
	}
};
/**
* Opens or creates the IndexedDB database.
* @returns {Promise<IDBDatabase>}
*/
function _openDatabase() {
	return new Promise((resolve, reject) => {
		if (typeof globalThis.indexedDB === "undefined") {
			reject(/* @__PURE__ */ new Error("IndexedDB is not available"));
			return;
		}
		const request = globalThis.indexedDB.open(_classPrivateFieldGet2(_dbName, this), DB_VERSION);
		request.onerror = () => {
			reject(request.error);
		};
		request.onsuccess = () => {
			resolve(request.result);
		};
		request.onupgradeneeded = (event) => {
			/** @type {IDBDatabase} */
			const db = event.target.result;
			if (event.oldVersion < 1) db.createObjectStore(STORE_NAME);
		};
	});
}
var _alg = /* @__PURE__ */ new WeakMap();
var _store = /* @__PURE__ */ new WeakMap();
var _serverAllowedAlgorithms = /* @__PURE__ */ new WeakMap();
var _resourceNonces = /* @__PURE__ */ new WeakMap();
var _getTimeSkew = /* @__PURE__ */ new WeakMap();
var _DPoPSignatureProvider_brand = /* @__PURE__ */ new WeakSet();
var DPoPSignatureProvider = class {
	/**
	* @param {DPoPSignatureProviderOptions} options
	*/
	constructor(options) {
		_classPrivateMethodInitSpec(this, _DPoPSignatureProvider_brand);
		_classPrivateFieldInitSpec(this, _alg, void 0);
		_classPrivateFieldInitSpec(this, _store, void 0);
		_classPrivateFieldInitSpec(this, _serverAllowedAlgorithms, void 0);
		_classPrivateFieldInitSpec(this, _resourceNonces, /* @__PURE__ */ new Map());
		_classPrivateFieldInitSpec(this, _getTimeSkew, void 0);
		const { issuerUrl, clientId, serverSupportedAlgorithms, requestedAlgorithm, strictStorage = false, getTimeSkew } = options;
		_classPrivateFieldSet2(_getTimeSkew, this, getTimeSkew);
		if (typeof crypto === "undefined" || !crypto.subtle) throw new Error("DPoP requires Web Crypto API (crypto.subtle) which is not available in this environment.");
		if (!issuerUrl) throw new Error("DPoP requires issuerUrl");
		if (!clientId) throw new Error("DPoP requires clientId");
		if (!serverSupportedAlgorithms || !Array.isArray(serverSupportedAlgorithms)) throw new Error("DPoP requires serverSupportedAlgorithms array");
		_classPrivateFieldSet2(_serverAllowedAlgorithms, this, serverSupportedAlgorithms);
		let chosenAlgorithm = BrowserSignatureAlgs.ES256;
		if (requestedAlgorithm !== void 0) {
			if (!_classPrivateFieldGet2(_serverAllowedAlgorithms, this).includes(requestedAlgorithm)) throw new Error(`Requested algorithm '${requestedAlgorithm}' is not supported by the server. Server supports: ${_classPrivateFieldGet2(_serverAllowedAlgorithms, this).join(", ")}`);
			chosenAlgorithm = requestedAlgorithm;
		}
		_classPrivateFieldSet2(_alg, this, chosenAlgorithm);
		_classPrivateFieldSet2(_store, this, new DPoPStoreManager(issuerUrl.toString(), clientId, strictStorage));
	}
	init() {
		var _this6 = this;
		return _asyncToGenerator(function* () {
			yield _classPrivateFieldGet2(_store, _this6).init();
			let state = yield _classPrivateFieldGet2(_store, _this6).get();
			if (state) {
				const expectedParams = KEY_GEN_PARAMS[_classPrivateFieldGet2(_alg, _this6)];
				const storedAlg = state.keys.publicKey.algorithm;
				if (storedAlg.name !== expectedParams.name || expectedParams.namedCurve && storedAlg.namedCurve !== expectedParams.namedCurve) {
					console.warn("[KEYCLOAK] Stored DPoP key algorithm does not match requested algorithm, regenerating key pair.");
					yield _classPrivateFieldGet2(_store, _this6).flush();
					state = void 0;
				}
			}
			if (!state) {
				state = { keys: yield _assertClassBrand(_DPoPSignatureProvider_brand, _this6, _generateKeyPair).call(_this6) };
				yield _classPrivateFieldGet2(_store, _this6).set(state);
			}
		})();
	}
	/**
	* Clear all stored DPoP state (keys and nonce) for this client. Called on logout.
	* Only affects the keys for this specific issuer+clientId combination.
	* @returns {Promise<void>}
	*/
	flush() {
		var _this9 = this;
		return _asyncToGenerator(function* () {
			yield _classPrivateFieldGet2(_store, _this9).flush();
		})();
	}
	/**
	* Get the stored authorization server nonce.
	* @returns {Promise<string | undefined>}
	*/
	getAuthServerNonce() {
		var _this10 = this;
		return _asyncToGenerator(function* () {
			const state = yield _classPrivateFieldGet2(_store, _this10).get();
			return state === null || state === void 0 ? void 0 : state.nonce;
		})();
	}
	/**
	* Update the authorization server nonce. Called after receiving DPoP-Nonce header.
	* @param {string} nonce
	* @returns {Promise<void>}
	*/
	updateAuthServerNonce(nonce) {
		var _this11 = this;
		return _asyncToGenerator(function* () {
			yield _classPrivateFieldGet2(_store, _this11).updateNonce(nonce);
		})();
	}
	/**
	* Get the stored resource server nonce for a given origin.
	* @param {string} origin - The resource server origin (e.g., "https://api.example.com")
	* @returns {string | undefined} The stored nonce, or undefined if none exists
	*/
	getResourceServerNonce(origin) {
		return _classPrivateFieldGet2(_resourceNonces, this).get(origin);
	}
	/**
	* Update the resource server nonce for a given origin. Called after receiving DPoP-Nonce header.
	* Silently ignores invalid nonces to prevent DoS attacks.
	* @param {string} origin - The resource server origin
	* @param {string} nonce - The nonce from the DPoP-Nonce response header
	*/
	updateResourceServerNonce(origin, nonce) {
		if (!isValidNonce(nonce)) return;
		_classPrivateFieldGet2(_resourceNonces, this).set(origin, nonce);
	}
	/**
	* @param {string} url
	* @param {string} httpMethod
	* @param {string} [accessToken] Access token if calling resource server
	* @param {string} [nonce] Server-provided nonce
	* @returns {Promise<string>}
	*/
	generateDPoPProof(url, httpMethod, accessToken, nonce) {
		var _this12 = this;
		return _asyncToGenerator(function* () {
			var _this$getTimeSkew, _classPrivateFieldGet2$1;
			const payload = _objectSpread2(_objectSpread2({
				jti: crypto.randomUUID(),
				htm: httpMethod,
				htu: (() => {
					const urlObj = new URL(url);
					return urlObj.origin + urlObj.pathname;
				})(),
				iat: Math.floor(Date.now() / 1e3) - ((_this$getTimeSkew = (_classPrivateFieldGet2$1 = _classPrivateFieldGet2(_getTimeSkew, _this12)) === null || _classPrivateFieldGet2$1 === void 0 ? void 0 : _classPrivateFieldGet2$1.call(_this12)) !== null && _this$getTimeSkew !== void 0 ? _this$getTimeSkew : 0)
			}, accessToken !== void 0 && { ath: base64UrlEncodeBuffer(yield sha256Digest(accessToken)) }), nonce !== void 0 && { nonce });
			const state = yield _classPrivateFieldGet2(_store, _this12).get();
			if (state === void 0) throw new Error("DPoP not initialized");
			const exportedJwk = yield crypto.subtle.exportKey("jwk", state.keys.publicKey);
			const header = {
				alg: _classPrivateFieldGet2(_alg, _this12),
				typ: "dpop+jwt",
				jwk: {
					crv: exportedJwk.crv,
					kty: exportedJwk.kty,
					x: exportedJwk.x,
					y: exportedJwk.y
				}
			};
			const te = new TextEncoder();
			const unsignedToken = `${base64UrlEncodeBuffer(te.encode(JSON.stringify(header)))}.${base64UrlEncodeBuffer(te.encode(JSON.stringify(payload)))}`;
			return `${unsignedToken}.${base64UrlEncodeBuffer(yield _assertClassBrand(_DPoPSignatureProvider_brand, _this12, _sign).call(_this12, te.encode(unsignedToken), state.keys.privateKey))}`;
		})();
	}
};
/**
* @returns {Promise<CryptoKeyPair>}
*/
function _generateKeyPair() {
	var _this7 = this;
	return _asyncToGenerator(function* () {
		const params = KEY_GEN_PARAMS[_classPrivateFieldGet2(_alg, _this7)];
		if (!params) throw new Error(`Unknown signature algorithm: ${_classPrivateFieldGet2(_alg, _this7)}`);
		try {
			return yield crypto.subtle.generateKey(params, false, ["sign"]);
		} catch (ex) {
			if (!(ex instanceof DOMException && ex.name === "NotSupportedError")) throw ex;
			if (_classPrivateFieldGet2(_alg, _this7) !== BrowserSignatureAlgs.EdDSA) throw ex;
			const fallback = ECDSA_FALLBACK_ORDER.find((alg) => _classPrivateFieldGet2(_serverAllowedAlgorithms, _this7).includes(alg));
			if (!fallback) throw new Error("No supported algorithm available in this browser");
			_classPrivateFieldSet2(_alg, _this7, fallback);
			return _assertClassBrand(_DPoPSignatureProvider_brand, _this7, _generateKeyPair).call(_this7);
		}
	})();
}
/**
* @param {Uint8Array<ArrayBuffer>} msg
* @param {CryptoKey} key
* @returns {Promise<ArrayBuffer>}
*/
function _sign(msg, key) {
	var _this8 = this;
	return _asyncToGenerator(function* () {
		const params = SIGN_PARAMS[_classPrivateFieldGet2(_alg, _this8)];
		if (!params) throw new Error(`Unknown signature algorithm: ${_classPrivateFieldGet2(_alg, _this8)}`);
		return yield crypto.subtle.sign(params, key, msg);
	})();
}
/**
* @param {string} message
* @see https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest#basic_example
*/
function sha256Digest(_x4) {
	return _sha256Digest.apply(this, arguments);
}
function _sha256Digest() {
	_sha256Digest = _asyncToGenerator(function* (message) {
		const data = new TextEncoder().encode(message);
		if (typeof crypto === "undefined" || typeof crypto.subtle === "undefined") throw new Error("Web Crypto API is not available.");
		return yield crypto.subtle.digest("SHA-256", data);
	});
	return _sha256Digest.apply(this, arguments);
}
/**
* @param {ArrayBuffer | Uint8Array} buffer
*/
function base64UrlEncodeBuffer(buffer) {
	const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
	const binary = String.fromCharCode(...bytes);
	return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
export { BrowserSignatureAlgs, DPoPSignatureProvider };
