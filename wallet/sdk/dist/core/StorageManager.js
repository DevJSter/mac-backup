/**
 * STORAGE MANAGER - Handles AsyncStorage operations with encryption
 */
import { AsyncStorage } from '../utils/ReactNativeMocks';
import { StorageKeys } from '../types';
export class StorageManager {
    constructor(projectId) {
        this.projectId = projectId;
        this.encryptionKey = null;
        this.prefix = 'custom_wallet_sdk_';
        this.generateEncryptionKey();
    }
    /**
     * Initialize storage with encryption key
     */
    async generateEncryptionKey() {
        try {
            let key = await this.getItem(StorageKeys.ENCRYPTION_KEY);
            if (!key) {
                key = this.generateRandomKey();
                await this.setItem(StorageKeys.ENCRYPTION_KEY, key);
                console.log('🔐 Generated new encryption key');
            }
            this.encryptionKey = key;
        }
        catch (error) {
            console.error('Failed to initialize encryption key:', error);
            this.encryptionKey = this.generateRandomKey();
        }
    }
    /**
     * Store session data
     */
    async saveSession(topic, sessionData) {
        try {
            const key = this.getKey(StorageKeys.SESSION, topic);
            const encryptedData = await this.encrypt(JSON.stringify(sessionData));
            await this.setItem(key, encryptedData);
            // Add to session list
            await this.addToSessionList(topic);
            console.log('💾 Session saved:', topic.slice(0, 8) + '...');
        }
        catch (error) {
            console.error('Failed to save session:', error);
            throw error;
        }
    }
    /**
     * Get session data
     */
    async getSession(topic) {
        try {
            const key = this.getKey(StorageKeys.SESSION, topic);
            const encryptedData = await this.getItem(key);
            if (!encryptedData) {
                return null;
            }
            const decryptedData = await this.decrypt(encryptedData);
            return JSON.parse(decryptedData);
        }
        catch (error) {
            console.error('Failed to get session:', error);
            return null;
        }
    }
    /**
     * Delete session
     */
    async deleteSession(topic) {
        try {
            const key = this.getKey(StorageKeys.SESSION, topic);
            await this.removeItem(key);
            // Remove from session list
            await this.removeFromSessionList(topic);
            console.log('🗑️ Session deleted:', topic.slice(0, 8) + '...');
        }
        catch (error) {
            console.error('Failed to delete session:', error);
            throw error;
        }
    }
    /**
     * Get all sessions
     */
    async getAllSessions() {
        try {
            const sessionList = await this.getSessionList();
            const sessions = [];
            for (const topic of sessionList) {
                const session = await this.getSession(topic);
                if (session) {
                    sessions.push(session);
                }
            }
            return sessions;
        }
        catch (error) {
            console.error('Failed to get all sessions:', error);
            return [];
        }
    }
    /**
     * Store wallet information
     */
    async saveWallet(walletId, walletInfo) {
        try {
            const key = this.getKey(StorageKeys.WALLET, walletId);
            const encryptedData = await this.encrypt(JSON.stringify(walletInfo));
            await this.setItem(key, encryptedData);
            // Add to wallet list
            await this.addToWalletList(walletId);
            console.log('💾 Wallet saved:', walletInfo.name);
        }
        catch (error) {
            console.error('Failed to save wallet:', error);
            throw error;
        }
    }
    /**
     * Get wallet information
     */
    async getWallet(walletId) {
        try {
            const key = this.getKey(StorageKeys.WALLET, walletId);
            const encryptedData = await this.getItem(key);
            if (!encryptedData) {
                return null;
            }
            const decryptedData = await this.decrypt(encryptedData);
            return JSON.parse(decryptedData);
        }
        catch (error) {
            console.error('Failed to get wallet:', error);
            return null;
        }
    }
    /**
     * Get all wallets
     */
    async getAllWallets() {
        try {
            const walletList = await this.getWalletList();
            const wallets = [];
            for (const walletId of walletList) {
                const wallet = await this.getWallet(walletId);
                if (wallet) {
                    wallets.push(wallet);
                }
            }
            return wallets;
        }
        catch (error) {
            console.error('Failed to get all wallets:', error);
            return [];
        }
    }
    /**
     * Store session data (alias for saveSession)
     */
    async storeSession(sessionData) {
        return this.saveSession(sessionData.topic, sessionData);
    }
    /**
     * Remove session (alias for deleteSession)
     */
    async removeSession(topic) {
        return this.deleteSession(topic);
    }
    /**
     * Store key-value pair
     */
    async setStorageValue(key, value) {
        try {
            const storageKey = this.getKey(StorageKeys.CUSTOM, key);
            await this.setItem(storageKey, value);
        }
        catch (error) {
            console.error('Failed to set storage value:', error);
            throw error;
        }
    }
    /**
     * Get value by key
     */
    async getStorageValue(key) {
        try {
            const storageKey = this.getKey(StorageKeys.CUSTOM, key);
            return await this.getItem(storageKey);
        }
        catch (error) {
            console.error('Failed to get storage value:', error);
            return null;
        }
    }
    /**
     * Clear all stored data
     */
    async clearAll() {
        try {
            const keys = await AsyncStorage.getAllKeys();
            const sdkKeys = keys.filter(key => key.startsWith(this.prefix));
            if (sdkKeys.length > 0) {
                await AsyncStorage.multiRemove(sdkKeys);
                console.log('🗑️ Cleared all storage data');
            }
        }
        catch (error) {
            console.error('Failed to clear storage:', error);
            throw error;
        }
    }
    /**
     * Get storage size and debug info
     */
    async getStorageInfo() {
        try {
            const keys = await AsyncStorage.getAllKeys();
            const sdkKeys = keys.filter(key => key.startsWith(this.prefix));
            const info = {
                totalKeys: sdkKeys.length,
                sessions: 0,
                wallets: 0,
                other: 0
            };
            for (const key of sdkKeys) {
                if (key.includes('session_'))
                    info.sessions++;
                else if (key.includes('wallet_'))
                    info.wallets++;
                else
                    info.other++;
            }
            return info;
        }
        catch (error) {
            console.error('Failed to get storage info:', error);
            return null;
        }
    }
    // Private methods
    getKey(type, identifier) {
        const baseKey = `${this.prefix}${this.projectId}_${type}`;
        return identifier ? `${baseKey}_${identifier}` : baseKey;
    }
    async setItem(key, value) {
        await AsyncStorage.setItem(key, value);
    }
    async getItem(key) {
        return await AsyncStorage.getItem(key);
    }
    async removeItem(key) {
        await AsyncStorage.removeItem(key);
    }
    async getSessionList() {
        try {
            const key = this.getKey(StorageKeys.SESSION_LIST);
            const listData = await this.getItem(key);
            return listData ? JSON.parse(listData) : [];
        }
        catch (error) {
            return [];
        }
    }
    async setSessionList(sessions) {
        try {
            const key = this.getKey(StorageKeys.SESSION_LIST);
            await this.setItem(key, JSON.stringify(sessions));
        }
        catch (error) {
            console.error('Failed to update session list:', error);
        }
    }
    async addToSessionList(topic) {
        const sessions = await this.getSessionList();
        if (!sessions.includes(topic)) {
            sessions.push(topic);
            await this.setSessionList(sessions);
        }
    }
    async removeFromSessionList(topic) {
        const sessions = await this.getSessionList();
        const filtered = sessions.filter(t => t !== topic);
        await this.setSessionList(filtered);
    }
    async getWalletList() {
        try {
            const key = this.getKey(StorageKeys.WALLET_LIST);
            const listData = await this.getItem(key);
            return listData ? JSON.parse(listData) : [];
        }
        catch (error) {
            return [];
        }
    }
    async setWalletList(wallets) {
        try {
            const key = this.getKey(StorageKeys.WALLET_LIST);
            await this.setItem(key, JSON.stringify(wallets));
        }
        catch (error) {
            console.error('Failed to update wallet list:', error);
        }
    }
    async addToWalletList(walletId) {
        const wallets = await this.getWalletList();
        if (!wallets.includes(walletId)) {
            wallets.push(walletId);
            await this.setWalletList(wallets);
        }
    }
    generateRandomKey() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        for (let i = 0; i < 32; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }
    async encrypt(data) {
        // Simple XOR encryption for demo (use proper crypto library in production)
        if (!this.encryptionKey) {
            return data;
        }
        let encrypted = '';
        for (let i = 0; i < data.length; i++) {
            const keyChar = this.encryptionKey.charCodeAt(i % this.encryptionKey.length);
            const dataChar = data.charCodeAt(i);
            encrypted += String.fromCharCode(dataChar ^ keyChar);
        }
        return Buffer.from(encrypted, 'binary').toString('base64');
    }
    async decrypt(encryptedData) {
        // Simple XOR decryption for demo (use proper crypto library in production)
        if (!this.encryptionKey) {
            return encryptedData;
        }
        try {
            const encrypted = Buffer.from(encryptedData, 'base64').toString('binary');
            let decrypted = '';
            for (let i = 0; i < encrypted.length; i++) {
                const keyChar = this.encryptionKey.charCodeAt(i % this.encryptionKey.length);
                const encryptedChar = encrypted.charCodeAt(i);
                decrypted += String.fromCharCode(encryptedChar ^ keyChar);
            }
            return decrypted;
        }
        catch (error) {
            console.error('Decryption failed:', error);
            return encryptedData;
        }
    }
}
