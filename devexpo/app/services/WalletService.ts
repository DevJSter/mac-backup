// / src/services/walletService.js
import { ethers } from 'ethers';
import MetaMaskWebSocketClient from '../../utils/MetaMaskWebSocketClient';

// Create Alchemy provider for read-only operations (replace YOUR_ALCHEMY_API_KEY with your actual key)
export const alchemyProvider = new ethers.providers.JsonRpcProvider('https://eth-mainnet.g.alchemy.com/v2/hArYCRb37lmkWRshxVojE');

// WebSocket client for MetaMask deep linking service
export let wsClient: MetaMaskWebSocketClient | null = null;
export let provider: ethers.providers.JsonRpcProvider | null = null;
export let signer: ethers.Signer | null = null;
export let walletAddress: string | null = null;
export let chainId: string | null = null;

export async function initializeMetaMaskClient(serverUrl: string = 'ws://localhost:8080') {
  if (!wsClient) {
    wsClient = new MetaMaskWebSocketClient(serverUrl);
    await wsClient.connect();
  }
  return wsClient;
}

export async function connectWallet(): Promise<{ address: string; chainId: string }> {
  try {
    if (!wsClient) {
      throw new Error('MetaMask client not initialized');
    }

    const walletData = await wsClient.connectWallet();

    // Create ethers provider and signer
    provider = new ethers.providers.JsonRpcProvider('https://eth-mainnet.g.alchemy.com/v2/hArYCRb37lmkWRshxVojE');
    signer = provider.getSigner(walletData.address);

    walletAddress = walletData.address;
    chainId = walletData.chainId;

    return { address: walletData.address, chainId: walletData.chainId };
  } catch (error) {
    console.error('Failed to connect wallet:', error);
    throw error;
  }
}

export async function disconnectWallet(): Promise<void> {
  if (wsClient) {
    await wsClient.disconnectWallet();
  }

  provider = null;
  signer = null;
  walletAddress = null;
  chainId = null;

  console.log('Wallet disconnected');
}

export async function signMessage(message: string): Promise<string> {
  if (!wsClient) {
    throw new Error('MetaMask client not initialized');
  }

  return await wsClient.signMessage(message);
}

export async function sendTransaction(transaction: any): Promise<string> {
  if (!wsClient) {
    throw new Error('MetaMask client not initialized');
  }

  return await wsClient.sendTransaction(transaction);
}

export async function signTypedData(typedData: any, version: string = 'V4'): Promise<string> {
  if (!wsClient) {
    throw new Error('MetaMask client not initialized');
  }

  return await wsClient.signTypedData(typedData, version);
}

export async function switchChain(chainId: string): Promise<void> {
  if (!wsClient) {
    throw new Error('MetaMask client not initialized');
  }

  await wsClient.switchChain(chainId);
}

export async function addChain(chainData: any): Promise<void> {
  if (!wsClient) {
    throw new Error('MetaMask client not initialized');
  }

  await wsClient.addChain(chainData);
}

export async function getAccounts(): Promise<string[]> {
  if (!wsClient) {
    throw new Error('MetaMask client not initialized');
  }

  return await wsClient.getAccounts();
}

export async function getChainId(): Promise<string> {
  if (!wsClient) {
    throw new Error('MetaMask client not initialized');
  }

  return await wsClient.getChainId();
}

// Utility functions using Alchemy provider for read operations
export async function getBalance(address: string) {
  try {
    const balance = await alchemyProvider.getBalance(address);
    return ethers.utils.formatEther(balance);
  } catch (error) {
    console.error('Error fetching balance:', error);
    return null;
  }
}

export async function getBlockNumber() {
  try {
    return await alchemyProvider.getBlockNumber();
  } catch (error) {
    console.error('Error fetching block number:', error);
    return null;
  }
}