/**
 * DEEPLINK MANAGER - Handles custom URI schemes and wallet app integration
 */

import { Linking, Platform } from '../utils/ReactNativeMocks';
import { WalletInfo, DeepLinkResponse } from '../types';

export class DeepLinkManager {
  private customScheme: string;
  private listeners: Array<(url: string) => void> = [];

  constructor(private projectId: string, customScheme?: string) {
    this.customScheme = customScheme || `customwallet-${projectId}`;
    this.initializeDeepLinking();
  }

  /**
   * Initialize deep linking handlers
   */
  private initializeDeepLinking(): void {
    // Handle app launch from deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        console.log('🔗 App launched with URL:', url);
        this.handleDeepLink(url);
      }
    });

    // Handle deep links while app is running
    const linkingListener = Linking.addEventListener('url', (event) => {
      console.log('🔗 Received deep link:', event.url);
      this.handleDeepLink(event.url);
    });

    // Store reference to remove listener later
    if (typeof linkingListener === 'object' && linkingListener.remove) {
      // React Native 0.65+
      this.cleanup = () => linkingListener.remove();
    }
  }

  private cleanup?: () => void;

  /**
   * Add deep link listener
   */
  public addListener(callback: (url: string) => void): void {
    this.listeners.push(callback);
  }

  /**
   * Remove deep link listener
   */
  public removeListener(callback: (url: string) => void): void {
    const index = this.listeners.indexOf(callback);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  /**
   * Generate wallet connection URI
   */
  public generateConnectionURI(
    topic: string,
    publicKey: string,
    relayUrl: string,
    metadata: any
  ): string {
    const params = new URLSearchParams({
      topic,
      publicKey,
      relay: relayUrl,
      metadata: JSON.stringify(metadata),
      timestamp: Date.now().toString()
    });

    return `${this.customScheme}://connect?${params.toString()}`;
  }

  /**
   * Parse connection URI
   */
  public parseConnectionURI(uri: string): DeepLinkResponse | null {
    try {
      const url = new URL(uri);
      
      if (url.protocol !== `${this.customScheme}:`) {
        console.warn('Invalid URI scheme:', url.protocol);
        return null;
      }

      const params = Object.fromEntries(url.searchParams.entries());
      
      if (url.pathname.startsWith('//connect') || url.pathname === '/connect') {
        return {
          type: 'connect',
          topic: params.topic,
          publicKey: params.publicKey,
          relay: params.relay,
          metadata: params.metadata ? JSON.parse(params.metadata) : null,
          timestamp: params.timestamp ? parseInt(params.timestamp) : Date.now()
        };
      }

      if (url.pathname.startsWith('//approve') || url.pathname === '/approve') {
        return {
          type: 'approve',
          topic: params.topic,
          accounts: params.accounts ? JSON.parse(params.accounts) : [],
          chainId: params.chainId || '1',
          timestamp: params.timestamp ? parseInt(params.timestamp) : Date.now()
        };
      }

      if (url.pathname.startsWith('//reject') || url.pathname === '/reject') {
        return {
          type: 'reject',
          topic: params.topic,
          reason: params.reason || 'User rejected',
          timestamp: params.timestamp ? parseInt(params.timestamp) : Date.now()
        };
      }

      console.warn('Unknown URI path:', url.pathname);
      return null;
    } catch (error) {
      console.error('Failed to parse URI:', error);
      return null;
    }
  }

  /**
   * Open wallet app with connection request
   */
  public async openWallet(wallet: WalletInfo, connectionURI: string): Promise<boolean> {
    try {
      let walletURL: string;

      if (Platform.OS === 'ios') {
        // iOS universal links or custom schemes
        if (wallet.mobile?.universal) {
          walletURL = `${wallet.mobile.universal}?uri=${encodeURIComponent(connectionURI)}`;
        } else if (wallet.mobile?.native) {
          walletURL = `${wallet.mobile.native}?uri=${encodeURIComponent(connectionURI)}`;
        } else {
          throw new Error('No iOS deep link available for this wallet');
        }
      } else {
        // Android intent or custom schemes
        if (wallet.mobile?.native) {
          walletURL = `${wallet.mobile.native}?uri=${encodeURIComponent(connectionURI)}`;
        } else if (wallet.mobile?.universal) {
          walletURL = `${wallet.mobile.universal}?uri=${encodeURIComponent(connectionURI)}`;
        } else {
          throw new Error('No Android deep link available for this wallet');
        }
      }

      console.log('🚀 Opening wallet:', wallet.name);
      console.log('🔗 Wallet URL:', walletURL);

      const canOpen = await Linking.canOpenURL(walletURL);
      
      if (!canOpen) {
        console.warn('Cannot open wallet URL, trying fallback...');
        return this.openWalletFallback(wallet);
      }

      await Linking.openURL(walletURL);
      return true;
    } catch (error) {
      console.error('Failed to open wallet:', error);
      return this.openWalletFallback(wallet);
    }
  }

  /**
   * Get available wallets that can be opened
   */
  public async getAvailableWallets(wallets: WalletInfo[]): Promise<WalletInfo[]> {
    const available: WalletInfo[] = [];

    for (const wallet of wallets) {
      try {
        const urls = this.getWalletURLs(wallet);
        
        for (const url of urls) {
          const canOpen = await Linking.canOpenURL(url);
          if (canOpen) {
            available.push(wallet);
            break;
          }
        }
      } catch (error) {
        console.warn(`Failed to check wallet availability: ${wallet.name}`, error);
      }
    }

    return available;
  }

  /**
   * Get installed wallets (alias for getAvailableWallets)
   */
  public async getInstalledWallets(wallets?: WalletInfo[]): Promise<WalletInfo[]> {
    // Return mock wallets if none provided
    const defaultWallets: WalletInfo[] = wallets || [
      {
        id: 'metamask',
        name: 'MetaMask',
        chains: ['eip155:1'],
        methods: ['eth_sendTransaction', 'personal_sign'],
        events: ['accountsChanged'],
        mobile: {
          native: 'metamask://',
          universal: 'https://metamask.app.link'
        }
      }
    ];
    
    return this.getAvailableWallets(defaultWallets);
  }

  /**
   * Generate QR code data for wallet connection
   */
  public generateQRCodeData(connectionURI: string): string {
    // Return the URI directly for QR code generation
    return connectionURI;
  }

  /**
   * Check if URL belongs to our app
   */
  public isOurScheme(url: string): boolean {
    return url.startsWith(`${this.customScheme}:`);
  }

  /**
   * Get custom scheme
   */
  public getCustomScheme(): string {
    return this.customScheme;
  }

  /**
   * Cleanup resources
   */
  public destroy(): void {
    this.listeners = [];
    if (this.cleanup) {
      this.cleanup();
    }
  }

  // Private methods

  private handleDeepLink(url: string): void {
    if (!this.isOurScheme(url)) {
      return;
    }

    // Notify all listeners
    this.listeners.forEach(listener => {
      try {
        listener(url);
      } catch (error) {
        console.error('Deep link listener error:', error);
      }
    });
  }

  private getWalletURLs(wallet: WalletInfo): string[] {
    const urls: string[] = [];

    if (Platform.OS === 'ios') {
      if (wallet.mobile?.universal) urls.push(wallet.mobile.universal);
      if (wallet.mobile?.native) urls.push(wallet.mobile.native);
    } else {
      if (wallet.mobile?.native) urls.push(wallet.mobile.native);
      if (wallet.mobile?.universal) urls.push(wallet.mobile.universal);
    }

    return urls;
  }

  private async openWalletFallback(wallet: WalletInfo): Promise<boolean> {
    try {
      // Try to open wallet's homepage or app store link
      if (wallet.homepage) {
        const canOpen = await Linking.canOpenURL(wallet.homepage);
        if (canOpen) {
          await Linking.openURL(wallet.homepage);
          return true;
        }
      }

      // Try app store links
      const storeUrl = Platform.OS === 'ios' 
        ? wallet.app?.ios 
        : wallet.app?.android;

      if (storeUrl) {
        const canOpen = await Linking.canOpenURL(storeUrl);
        if (canOpen) {
          console.log('📱 Opening app store for wallet:', wallet.name);
          await Linking.openURL(storeUrl);
          return true;
        }
      }

      console.warn('No fallback URL available for wallet:', wallet.name);
      return false;
    } catch (error) {
      console.error('Fallback opening failed:', error);
      return false;
    }
  }
}