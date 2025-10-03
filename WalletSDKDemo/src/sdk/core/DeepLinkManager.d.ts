/**
 * DEEPLINK MANAGER - Handles custom URI schemes and wallet app integration
 */
import { WalletInfo, DeepLinkResponse } from '../types';
export declare class DeepLinkManager {
    private projectId;
    private customScheme;
    private listeners;
    constructor(projectId: string, customScheme?: string);
    /**
     * Initialize deep linking handlers
     */
    private initializeDeepLinking;
    private cleanup?;
    /**
     * Add deep link listener
     */
    addListener(callback: (url: string) => void): void;
    /**
     * Remove deep link listener
     */
    removeListener(callback: (url: string) => void): void;
    /**
     * Generate wallet connection URI
     */
    generateConnectionURI(topic: string, publicKey: string, relayUrl: string, metadata: any): string;
    /**
     * Parse connection URI
     */
    parseConnectionURI(uri: string): DeepLinkResponse | null;
    /**
     * Open wallet app with connection request
     */
    openWallet(wallet: WalletInfo, connectionURI: string): Promise<boolean>;
    /**
     * Get available wallets that can be opened
     */
    getAvailableWallets(wallets: WalletInfo[]): Promise<WalletInfo[]>;
    /**
     * Get installed wallets (alias for getAvailableWallets)
     */
    getInstalledWallets(wallets?: WalletInfo[]): Promise<WalletInfo[]>;
    /**
     * Generate QR code data for wallet connection
     */
    generateQRCodeData(connectionURI: string): string;
    /**
     * Check if URL belongs to our app
     */
    isOurScheme(url: string): boolean;
    /**
     * Get custom scheme
     */
    getCustomScheme(): string;
    /**
     * Cleanup resources
     */
    destroy(): void;
    private handleDeepLink;
    private getWalletURLs;
    private openWalletFallback;
}
//# sourceMappingURL=DeepLinkManager.d.ts.map