// SimpleMetaMaskConnector.js - Pure deep linking approach, no SDK needed
import { Linking, Platform } from 'react-native';
import { ethers } from 'ethers'; // Only for signing/transaction formatting

interface DeepLinkEvent {
  url: string;
}

export class SimpleMetaMaskConnector {
  appScheme: string;
  account: string | null;
  chainId: string | null;
  isConnected: boolean;
  linkingListener: { remove: () => void } | null;
  onConnectionSuccess?: (result: { address: string, chainId: string }) => void;
  onConnectionError?: (error: any) => void;
  onSignSuccess?: (signature: string) => void;
  onSignError?: (error: any) => void;
  onTransactionSuccess?: (hash: string) => void;
  onTransactionError?: (error: any) => void;

  constructor(appScheme = 'yourapp') {
    this.appScheme = appScheme;
    this.account = null;
    this.chainId = null;
    this.isConnected = false;
    this.linkingListener = null;

    // Set up deep link listener
    this.setupDeepLinkListener();
  }

  setupDeepLinkListener() {
    // Listen for deep link responses
    this.linkingListener = Linking.addEventListener('url', this.handleDeepLink.bind(this));
    
    // Check if app was opened with a deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        this.handleDeepLink({ url });
      }
    });
  }


  handleDeepLink(event: DeepLinkEvent): void {
    const url = event.url;
    console.log('Received deep link:', url);
    
    try {
      // Parse different types of responses
      if (url.includes('connect-response')) {
        this.handleConnectResponse(url);
      } else if (url.includes('sign-response')) {
        this.handleSignResponse(url);
      } else if (url.includes('transaction-response')) {
        this.handleTransactionResponse(url);
      }
    } catch (error) {
      console.error('Error handling deep link:', error);
    }
  }

  handleConnectResponse(url : string) {
    const urlParts = url.split('?');
    if (urlParts.length > 1) {
      const params = new URLSearchParams(urlParts[1]);
      const address = params.get('address');
      const chainId = params.get('chainId');
      const error = params.get('error');

      if (error) {
        this.onConnectionError?.(error);
      } else if (address) {
        this.account = address;
        this.chainId = chainId || '1';
        this.isConnected = true;
        this.onConnectionSuccess?.({ address, chainId: this.chainId });
      }
    }
  }

  handleSignResponse(url: string) {
    const urlParts = url.split('?');
    if (urlParts.length > 1) {
      const params = new URLSearchParams(urlParts[1]);
      const signature = params.get('signature');
      const error = params.get('error');

      if (error) {
        this.onSignError?.(error);
      } else if (signature) {
        this.onSignSuccess?.(signature);
      }
    }
  }

  handleTransactionResponse(url: string) {
    const urlParts = url.split('?');
    if (urlParts.length > 1) {
      const params = new URLSearchParams(urlParts[1]);
      const hash = params.get('hash');
      const error = params.get('error');

      if (error) {
        this.onTransactionError?.(error);
      } else if (hash) {
        this.onTransactionSuccess?.(hash);
      }
    }
  }

  async connect() {
    try {
      // Check if MetaMask is installed
      const metamaskInstalled = await this.isMetaMaskInstalled();
      if (!metamaskInstalled) {
        throw new Error('MetaMask not installed');
      }

      // Create connection deep link
      const connectUrl = this.buildConnectUrl();
      
      // Open MetaMask
      await Linking.openURL(connectUrl);
      
      return new Promise((resolve, reject) => {
        this.onConnectionSuccess = resolve;
        this.onConnectionError = reject;
        
        // Timeout after 30 seconds
        setTimeout(() => {
          reject(new Error('Connection timeout'));
        }, 30000);
      });
    } catch (error) {
      throw error;
    }
  }

  async signMessage(message: string) {
    if (!this.isConnected) {
      throw new Error('Not connected to MetaMask');
    }

    try {
      const signUrl = this.buildSignUrl(message);
      await Linking.openURL(signUrl);
      
      return new Promise((resolve, reject) => {
        this.onSignSuccess = resolve;
        this.onSignError = reject;
        
        setTimeout(() => {
          reject(new Error('Signing timeout'));
        }, 60000);
      });
    } catch (error) {
      throw error;
    }
  }

  async sendTransaction(to: string, value = '0', data = '0x') {
    if (!this.isConnected) {
      throw new Error('Not connected to MetaMask');
    }

    try {
      const txUrl = this.buildTransactionUrl(to, value, data);
      await Linking.openURL(txUrl);
      
      return new Promise((resolve, reject) => {
        this.onTransactionSuccess = resolve;
        this.onTransactionError = reject;
        
        setTimeout(() => {
          reject(new Error('Transaction timeout'));
        }, 120000);
      });
    } catch (error) {
      throw error;
    }
  }

  buildConnectUrl() {
    const callbackUrl = `${this.appScheme}://connect-response`;
    return `metamask://connect?redirect=${encodeURIComponent(callbackUrl)}`;
  }

  buildSignUrl(message: string) {
    const callbackUrl = `${this.appScheme}://sign-response`;
    const messageHex = ethers.utils.hexlify(ethers.utils.toUtf8Bytes(message));
    
    return `metamask://sign?` +
           `message=${encodeURIComponent(messageHex)}&` +
           `address=${this.account}&` +
           `redirect=${encodeURIComponent(callbackUrl)}`;
  }

  buildTransactionUrl(to: any, value: string, data: string) {
    const callbackUrl = `${this.appScheme}://transaction-response`;
    
    // Convert value to hex if it's a string
    const valueHex = typeof value === 'string' ? 
      ethers.utils.parseEther(value).toHexString() : value;
    
    return `metamask://send?` +
           `to=${to}&` +
           `value=${valueHex}&` +
           `data=${data}&` +
           `from=${this.account}&` +
           `redirect=${encodeURIComponent(callbackUrl)}`;
  }

  async isMetaMaskInstalled() {
    try {
      const canOpen = await Linking.canOpenURL('metamask://');
      return canOpen;
    } catch (error) {
      return false;
    }
  }

  async openMetaMaskAppStore() {
    const storeUrl = Platform.OS === 'ios' 
      ? 'https://apps.apple.com/app/metamask/id1438144202'
      : 'https://play.google.com/store/apps/details?id=io.metamask';
    
    await Linking.openURL(storeUrl);
  }

  disconnect() {
    this.account = null;
    this.chainId = null;
    this.isConnected = false;
  }

  cleanup() {
    if (this.linkingListener) {
      this.linkingListener.remove();
    }
  }
}