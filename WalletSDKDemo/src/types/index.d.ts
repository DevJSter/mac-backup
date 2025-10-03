/**
 * TYPE DEFINITIONS FOR CUSTOM WALLET CONNECT SDK
 */
export interface SDKConfig {
    /** Your project ID */
    projectId: string;
    /** Your API key from the backend dashboard */
    apiKey: string;
    /** Backend API URL */
    apiUrl: string;
    /** WebSocket relay server URL */
    relayUrl: string;
    /** Custom URI scheme for your app (e.g., 'yourapp://') */
    customScheme?: string;
    /** App metadata */
    metadata: {
        name: string;
        description: string;
        url: string;
        icons: string[];
    };
    /** Environment */
    environment?: 'development' | 'staging' | 'production';
}
export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';
export interface WalletInfo {
    id: string;
    name: string;
    description?: string;
    homepage?: string;
    chains: string[];
    methods: string[];
    events: string[];
    icon?: string;
    mobile?: {
        native?: string;
        universal?: string;
    };
    desktop?: {
        native?: string;
        universal?: string;
    };
    app?: {
        ios?: string;
        android?: string;
    };
    metadata?: Record<string, any>;
}
export interface SessionData {
    topic: string;
    accounts: string[];
    chains: string[];
    walletInfo?: WalletInfo;
    expiry: number;
    createdAt: number;
    metadata?: {
        name: string;
        description: string;
        url: string;
        icons: string[];
    };
}
export interface ConnectOptions {
    /** Specific wallet to connect to (e.g., 'metamask', 'trust') */
    walletScheme?: string;
    /** Blockchain networks to request access to */
    chains?: string[];
    /** JSON-RPC methods to request permission for */
    methods?: string[];
    /** Events to subscribe to */
    events?: string[];
    /** Connection timeout in milliseconds */
    timeout?: number;
}
export interface MessagePayload {
    topic: string;
    type: string;
    payload: any;
    id?: number;
    timestamp?: number;
}
export interface SessionProposal {
    topic: string;
    symKey: string;
    proposer: {
        publicKey: string;
        metadata: {
            name: string;
            description: string;
            url: string;
            icons: string[];
        };
    };
    permissions: {
        blockchain: string[];
        jsonrpc: {
            methods: string[];
        };
    };
    expiry: number;
}
export interface DeepLinkData {
    scheme: string;
    host?: string;
    path?: string;
    query: Record<string, string>;
    wcUri?: string;
    timestamp: number;
}
export interface StoredSession extends SessionData {
    encryptedData?: string;
    lastUsed: number;
}
export interface APIResponse<T = any> {
    success: boolean;
    data?: T;
    error?: {
        code: string;
        message: string;
        details?: any;
    };
    timestamp: number;
}
export interface WebSocketMessage {
    id: string;
    topic: string;
    type: string;
    payload: any;
    timestamp: number;
    signature?: string;
}
export interface EncryptionKeys {
    privateKey: string;
    publicKey: string;
    symKey?: string;
}
export interface RelayMessage {
    topic: string;
    message: string;
    publishedAt: number;
    ttl: number;
    tag: number;
}
export interface SDKEvents {
    initialized: {
        config: SDKConfig;
    };
    connecting: void;
    connected: {
        session: SessionData;
    };
    disconnected: {
        reason?: string;
    };
    connectionError: {
        error: Error;
    };
    connectionLost: void;
    stateChanged: {
        state: ConnectionState;
    };
    qrCodeGenerated: {
        uri: string;
    };
    sessionRestored: {
        session: SessionData;
    };
    sessionUpdated: {
        session: SessionData;
    };
    sessionEvent: {
        event: string;
        data: any;
    };
    requestSent: {
        method: string;
        params: any[];
    };
    requestError: {
        method: string;
        error: Error;
    };
    deepLinkReceived: DeepLinkData;
    message: WebSocketMessage;
}
export type EventCallback<T> = (data: T) => void;
export type EventName = keyof SDKEvents;
export interface CreateSessionRequest {
    proposer: SessionProposal['proposer'];
    permissions: SessionProposal['permissions'];
    expiry?: number;
}
export interface CreateSessionResponse {
    topic: string;
    symKey: string;
    uri: string;
    expiry: number;
}
export interface SessionDetails {
    topic: string;
    state: 'pending' | 'active' | 'expired' | 'disconnected';
    accounts?: string[];
    chains?: string[];
    createdAt: number;
    lastActivity: number;
    expiry: number;
}
export interface ValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
}
export declare class SDKError extends Error {
    code: string;
    details?: any | undefined;
    constructor(message: string, code: string, details?: any | undefined);
}
export declare class ConnectionError extends SDKError {
    constructor(message: string, details?: any);
}
export declare class ValidationError extends SDKError {
    constructor(message: string, details?: any);
}
export declare class TimeoutError extends SDKError {
    constructor(message: string, details?: any);
}
export declare enum StorageKeys {
    SESSION = "session",
    SESSION_LIST = "session_list",
    WALLET = "wallet",
    WALLET_LIST = "wallet_list",
    ENCRYPTION_KEY = "encryption_key",
    CUSTOM = "custom"
}
export interface DeepLinkResponse {
    type: 'connect' | 'approve' | 'reject';
    topic: string;
    publicKey?: string;
    relay?: string;
    metadata?: any;
    accounts?: string[];
    chainId?: string;
    reason?: string;
    timestamp: number;
}
//# sourceMappingURL=index.d.ts.map