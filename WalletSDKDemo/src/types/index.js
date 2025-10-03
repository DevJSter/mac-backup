/**
 * TYPE DEFINITIONS FOR CUSTOM WALLET CONNECT SDK
 */
// Error types
export class SDKError extends Error {
    constructor(message, code, details) {
        super(message);
        this.code = code;
        this.details = details;
        this.name = 'SDKError';
    }
}
export class ConnectionError extends SDKError {
    constructor(message, details) {
        super(message, 'CONNECTION_ERROR', details);
        this.name = 'ConnectionError';
    }
}
export class ValidationError extends SDKError {
    constructor(message, details) {
        super(message, 'VALIDATION_ERROR', details);
        this.name = 'ValidationError';
    }
}
export class TimeoutError extends SDKError {
    constructor(message, details) {
        super(message, 'TIMEOUT_ERROR', details);
        this.name = 'TimeoutError';
    }
}
// Storage Keys
export var StorageKeys;
(function (StorageKeys) {
    StorageKeys["SESSION"] = "session";
    StorageKeys["SESSION_LIST"] = "session_list";
    StorageKeys["WALLET"] = "wallet";
    StorageKeys["WALLET_LIST"] = "wallet_list";
    StorageKeys["ENCRYPTION_KEY"] = "encryption_key";
    StorageKeys["CUSTOM"] = "custom";
})(StorageKeys || (StorageKeys = {}));
