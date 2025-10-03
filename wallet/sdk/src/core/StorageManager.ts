/**
 * STORAGE MANAGER - Handles AsyncStorage operations with encryption
 */

import { AsyncStorage } from '../utils/ReactNativeMocks';
import { SessionData, WalletInfo, StorageKeys } from '../types';

export class StorageManager {
  private encryptionKey: string | null = null;
  private readonly prefix = 'custom_wallet_sdk_';

  constructor(private projectId: string) {
    this.generateEncryptionKey();
  }

  /**
   * Initialize storage with encryption key
   */
  private async generateEncryptionKey(): Promise<void> {
    try {
      let key = await this.getItem(StorageKeys.ENCRYPTION_KEY);
      
      if (!key) {
        key = this.generateRandomKey();
        await this.setItem(StorageKeys.ENCRYPTION_KEY, key);
        console.log('🔐 Generated new encryption key');
      }
      
      this.encryptionKey = key;
    } catch (error) {
      console.error('Failed to initialize encryption key:', error);
      this.encryptionKey = this.generateRandomKey();
    }
  }

  /**
   * Store session data
   */
  public async saveSession(topic: string, sessionData: SessionData): Promise<void> {
    try {
      const key = this.getKey(StorageKeys.SESSION, topic);
      const encryptedData = await this.encrypt(JSON.stringify(sessionData));
      await this.setItem(key, encryptedData);
      
      // Add to session list
      await this.addToSessionList(topic);
      
      console.log('💾 Session saved:', topic.slice(0, 8) + '...');
    } catch (error) {
      console.error('Failed to save session:', error);
      throw error;
    }
  }

  /**
   * Get session data
   */
  public async getSession(topic: string): Promise<SessionData | null> {
    try {
      const key = this.getKey(StorageKeys.SESSION, topic);
      const encryptedData = await this.getItem(key);
      
      if (!encryptedData) {
        return null;
      }
      
      const decryptedData = await this.decrypt(encryptedData);
      return JSON.parse(decryptedData);
    } catch (error) {
      console.error('Failed to get session:', error);
      return null;
    }
  }

  /**
   * Delete session
   */
  public async deleteSession(topic: string): Promise<void> {
    try {
      const key = this.getKey(StorageKeys.SESSION, topic);
      await this.removeItem(key);
      
      // Remove from session list
      await this.removeFromSessionList(topic);
      
      console.log('🗑️ Session deleted:', topic.slice(0, 8) + '...');
    } catch (error) {
      console.error('Failed to delete session:', error);
      throw error;
    }
  }

  /**
   * Get all sessions
   */
  public async getAllSessions(): Promise<SessionData[]> {
    try {
      const sessionList = await this.getSessionList();
      const sessions: SessionData[] = [];
      
      for (const topic of sessionList) {
        const session = await this.getSession(topic);
        if (session) {
          sessions.push(session);
        }
      }
      
      return sessions;
    } catch (error) {
      console.error('Failed to get all sessions:', error);
      return [];
    }
  }

  /**
   * Store wallet information
   */
  public async saveWallet(walletId: string, walletInfo: WalletInfo): Promise<void> {
    try {
      const key = this.getKey(StorageKeys.WALLET, walletId);
      const encryptedData = await this.encrypt(JSON.stringify(walletInfo));
      await this.setItem(key, encryptedData);
      
      // Add to wallet list
      await this.addToWalletList(walletId);
      
      console.log('💾 Wallet saved:', walletInfo.name);
    } catch (error) {
      console.error('Failed to save wallet:', error);
      throw error;
    }
  }

  /**
   * Get wallet information
   */
  public async getWallet(walletId: string): Promise<WalletInfo | null> {
    try {
      const key = this.getKey(StorageKeys.WALLET, walletId);
      const encryptedData = await this.getItem(key);
      
      if (!encryptedData) {
        return null;
      }
      
      const decryptedData = await this.decrypt(encryptedData);
      return JSON.parse(decryptedData);
    } catch (error) {
      console.error('Failed to get wallet:', error);
      return null;
    }
  }

  /**
   * Get all wallets
   */
  public async getAllWallets(): Promise<WalletInfo[]> {
    try {
      const walletList = await this.getWalletList();
      const wallets: WalletInfo[] = [];
      
      for (const walletId of walletList) {
        const wallet = await this.getWallet(walletId);
        if (wallet) {
          wallets.push(wallet);
        }
      }
      
      return wallets;
    } catch (error) {
      console.error('Failed to get all wallets:', error);
      return [];
    }
  }

  /**
   * Store session data (alias for saveSession)
   */
  public async storeSession(sessionData: SessionData): Promise<void> {
    return this.saveSession(sessionData.topic, sessionData);
  }

  /**
   * Remove session (alias for deleteSession)
   */
  public async removeSession(topic: string): Promise<void> {
    return this.deleteSession(topic);
  }

  /**
   * Store key-value pair
   */
  public async setStorageValue(key: string, value: string): Promise<void> {
    try {
      const storageKey = this.getKey(StorageKeys.CUSTOM, key);
      await this.setItem(storageKey, value);
    } catch (error) {
      console.error('Failed to set storage value:', error);
      throw error;
    }
  }

  /**
   * Get value by key
   */
  public async getStorageValue(key: string): Promise<string | null> {
    try {
      const storageKey = this.getKey(StorageKeys.CUSTOM, key);
      return await this.getItem(storageKey);
    } catch (error) {
      console.error('Failed to get storage value:', error);
      return null;
    }
  }

  /**
   * Clear all stored data
   */
  public async clearAll(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const sdkKeys = keys.filter(key => key.startsWith(this.prefix));
      
      if (sdkKeys.length > 0) {
        await AsyncStorage.multiRemove(sdkKeys);
        console.log('🗑️ Cleared all storage data');
      }
    } catch (error) {
      console.error('Failed to clear storage:', error);
      throw error;
    }
  }

  /**
   * Get storage size and debug info
   */
  public async getStorageInfo(): Promise<any> {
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
        if (key.includes('session_')) info.sessions++;
        else if (key.includes('wallet_')) info.wallets++;
        else info.other++;
      }
      
      return info;
    } catch (error) {
      console.error('Failed to get storage info:', error);
      return null;
    }
  }

  // Private methods

  private getKey(type: StorageKeys, identifier?: string): string {
    const baseKey = `${this.prefix}${this.projectId}_${type}`;
    return identifier ? `${baseKey}_${identifier}` : baseKey;
  }

  private async setItem(key: string, value: string): Promise<void> {
    await AsyncStorage.setItem(key, value);
  }

  private async getItem(key: string): Promise<string | null> {
    return await AsyncStorage.getItem(key);
  }

  private async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
  }

  private async getSessionList(): Promise<string[]> {
    try {
      const key = this.getKey(StorageKeys.SESSION_LIST);
      const listData = await this.getItem(key);
      return listData ? JSON.parse(listData) : [];
    } catch (error) {
      return [];
    }
  }

  private async setSessionList(sessions: string[]): Promise<void> {
    try {
      const key = this.getKey(StorageKeys.SESSION_LIST);
      await this.setItem(key, JSON.stringify(sessions));
    } catch (error) {
      console.error('Failed to update session list:', error);
    }
  }

  private async addToSessionList(topic: string): Promise<void> {
    const sessions = await this.getSessionList();
    if (!sessions.includes(topic)) {
      sessions.push(topic);
      await this.setSessionList(sessions);
    }
  }

  private async removeFromSessionList(topic: string): Promise<void> {
    const sessions = await this.getSessionList();
    const filtered = sessions.filter(t => t !== topic);
    await this.setSessionList(filtered);
  }

  private async getWalletList(): Promise<string[]> {
    try {
      const key = this.getKey(StorageKeys.WALLET_LIST);
      const listData = await this.getItem(key);
      return listData ? JSON.parse(listData) : [];
    } catch (error) {
      return [];
    }
  }

  private async setWalletList(wallets: string[]): Promise<void> {
    try {
      const key = this.getKey(StorageKeys.WALLET_LIST);
      await this.setItem(key, JSON.stringify(wallets));
    } catch (error) {
      console.error('Failed to update wallet list:', error);
    }
  }

  private async addToWalletList(walletId: string): Promise<void> {
    const wallets = await this.getWalletList();
    if (!wallets.includes(walletId)) {
      wallets.push(walletId);
      await this.setWalletList(wallets);
    }
  }

  private generateRandomKey(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  private async encrypt(data: string): Promise<string> {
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

  private async decrypt(encryptedData: string): Promise<string> {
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
    } catch (error) {
      console.error('Decryption failed:', error);
      return encryptedData;
    }
  }
}