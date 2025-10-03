import React, { useEffect, useState } from 'react';
import { Text, View, StyleSheet, Button } from 'react-native';
import { getLatestBlock } from './services/ethersServices';
import { connectWallet, disconnectWallet, getBalance } from './services/WalletService';

export default function App() {
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  const [blockNumber, setBlockNumber] = useState<number | null>(null);
  const [balance, setBalance] = useState<string | null>(null);

  useEffect(() => {
    // Get latest block on app start
    const fetchBlock = async () => {
      const block = await getLatestBlock();
      setBlockNumber(block || null);
    };
    fetchBlock();
  }, []);

  useEffect(() => {
    // Update balance when account changes
    if (connected && account) {
      getBalance(account).then(setBalance);
    } else {
      setBalance(null);
    }
  }, [connected, account]);

  const handleConnect = async () => {
    try {
      setConnecting(true);
      const walletData = await connectWallet();
      setAccount(walletData.address);
      setChainId(walletData.chainId);
      setConnected(true);
    } catch (error) {
      console.error('Connection failed:', error);
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      await disconnectWallet();
      setConnected(false);
      setAccount(null);
      setChainId(null);
      setBalance(null);
    } catch (error) {
      console.error('Disconnect failed:', error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Web3 Wallet mew</Text>
      <Text style={styles.subtitle}>Using Alchemy Provider</Text>

      {blockNumber && (
        <Text style={styles.info}>Latest Block: {blockNumber}</Text>
      )}

      {connected && balance && (
        <>
          <Text style={styles.info}>Balance: {balance} ETH</Text>
          {account && <Text style={styles.info}>Address: {account}</Text>}
          {chainId && <Text style={styles.info}>Chain ID: {chainId}</Text>}
        </>
      )}

      <View style={styles.buttonContainer}>
        {!connected ? (
          <Button title="Connect Wallet" onPress={handleConnect} disabled={connecting} />
        ) : (
          <Button title="Disconnect" onPress={handleDisconnect} color="red" />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  info: {
    fontSize: 16,
    marginBottom: 10,
    textAlign: 'center',
  },
  buttonContainer: {
    marginTop: 20,
    width: 200,
  },
});