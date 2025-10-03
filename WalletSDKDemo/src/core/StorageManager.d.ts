/**
 * STORAGE MANAGER - Handles AsyncStorage operations with encryption
 */
import { SessionData, WalletInfo } from '../types';
export declare class StorageManager {
    private projectId;
    private encryptionKey;
    private readonly prefix;
    constructor(projectId: string);
    /**
     * Initialize storage with encryption key
     */
    private generateEncryptionKey;
    /**
     * Store session data
     */
    saveSession(topic: string, sessionData: SessionData): Promise<void>;
    /**
     * Get session data
     */
    getSession(topic: string): Promise<SessionData | null>;
    /**
     * Delete session
     */
    deleteSession(topic: string): Promise<void>;
    /**
     * Get all sessions
     */
    getAllSessions(): Promise<SessionData[]>;
    /**
     * Store wallet information
     */
    saveWallet(walletId: string, walletInfo: WalletInfo): Promise<void>;
    /**
     * Get wallet information
     */
    getWallet(walletId: string): Promise<WalletInfo | null>;
    /**
     * Get all wallets
     */
    getAllWallets(): Promise<WalletInfo[]>;
    /**
     * Store session data (alias for saveSession)
     */
    storeSession(sessionData: SessionData): Promise<void>;
    /**
     * Remove session (alias for deleteSession)
     */
    removeSession(topic: string): Promise<void>;
    /**
     * Store key-value pair
     */
    setStorageValue(key: string, value: string): Promise<void>;
    /**
     * Get value by key
     */
    getStorageValue(key: string): Promise<string | null>;
    /**
     * Clear all stored data
     */
    clearAll(): Promise<void>;
    /**
     * Get storage size and debug info
     */
    getStorageInfo(): Promise<any>;
    private getKey;
    private setItem;
    private getItem;
    private removeItem;
    private getSessionList;
    private setSessionList;
    private addToSessionList;
    private removeFromSessionList;
    private getWalletList;
    private setWalletList;
    private addToWalletList;
    private generateRandomKey;
    private encrypt;
    private decrypt;
}
//# sourceMappingURL=StorageManager.d.ts.map