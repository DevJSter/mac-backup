import MetaMaskWebSocketClient from './utils/MetaMaskWebSocketClient';

async function testWebSocketConnection() {
  console.log('Testing MetaMask WebSocket connection...');

  try {
    const client = new MetaMaskWebSocketClient('ws://localhost:8080');
    await client.connect();
    console.log('✅ WebSocket connection successful');

    // Test getting chain ID (should work without wallet connection)
    const chainId = await client.getChainId();
    console.log('✅ Chain ID retrieved:', chainId);

    client.disconnect();
    console.log('✅ WebSocket disconnected successfully');
    console.log('🎉 All tests passed!');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run the test
testWebSocketConnection();