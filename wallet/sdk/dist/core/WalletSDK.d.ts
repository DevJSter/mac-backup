/**
 * CUSTOM WALLET CONNECT SDK - CORE MODULE
 *
 * This is the main SDK entry point that provides wallet connection functionality
 * similar to Reown, but with your own backend infrastructure.
 */
import { EventEmitter } from '../utils/EventEmitter';
import { SDKConfig, ConnectionState, WalletInfo, SessionData, ConnectOptions } from '../types';
export declare class WalletSDK extends EventEmitter {
    private config;
    private connectionManager;
    private apiClient;
    private storageManager;
    private deepLinkManager;
    private encryptionManager;
    private connectionState;
    private currentSession;
    private isInitialized;
    constructor(config: SDKConfig);
    /**
     * Initialize the SDK
     */
    initialize(): Promise<void>;
    /**
     * Connect to a wallet
     */
    connect(options?: ConnectOptions): Promise<SessionData>;
    /**
     * Disconnect from wallet
     */
    disconnect(): Promise<void>;
    /**
     * Send request to connected wallet
     */
    sendRequest<T = any>(method: string, params: any[]): Promise<T>;
    /**
     * Get current connection state
     */
    getConnectionState(): ConnectionState;
    /**
     * Get current session data
     */
    getCurrentSession(): SessionData | null;
    /**
     * Get wallet addresses for connected accounts
     */
    getAddresses(): Promise<string[]>;
    /**
     * Get primary wallet address
     */
    getPrimaryAddress(): Promise<string>;
    /**
     * Get wallet balance for an address
     */
    getBalance(address?: string): Promise<string>;
    /**
     * Get connected wallet information
     */
    getWalletInfo(): WalletInfo | null;
    /**
     * Get available wallets (installed on device)
     */
    getAvailableWallets(): Promise<WalletInfo[]>;
    /**
     * Check if wallet is connected
     */
    isConnected(): boolean;
    private ensureInitialized;
    private setConnectionState;
    private setupEventListeners;
    private setupAppStateListener;
    private generateSessionProposal;
    private createConnectionURI;
    private connectToWallet;
    private waitForWalletResponse;
    private restoreSession;
    private handleIncomingMessage;
    private handleSessionUpdate;
    private handleSessionEvent;
    private handleSessionDisconnect;
    private handleUnexpectedDisconnect;
    private handleDeepLink;
    /**
     * Validate SDK configuration
     */
    private validateConfig;
}
//# sourceMappingURL=WalletSDK.d.ts.map