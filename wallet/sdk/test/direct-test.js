/**
 * Direct SDK test - bypassing the index module
 */

const { WalletSDK } = require('../dist/core/WalletSDK.js');

async function testSDKDirect() {
  console.log('🧪 Testing Custom Wallet SDK (Direct)...\n');

  try {
    // Create SDK instance
    const sdk = new WalletSDK({
      projectId: 'test-project-123',
      apiKey: 'test-api-key',
      apiUrl: 'https://api-test.example.com',
      relayUrl: 'wss://relay-test.example.com',
      customScheme: 'testwallet',
      metadata: {
        name: 'Test DApp',
        description: 'Testing the custom wallet SDK',
        url: 'https://test-dapp.com',
        icons: ['https://test-dapp.com/icon.png']
      }
    });

    console.log('✅ SDK instance created successfully');
    console.log('📊 Config:', sdk.getConfig().metadata.name);

    // Initialize SDK
    await sdk.initialize();
    console.log('✅ SDK initialized successfully');

    // Test connection state
    const state = sdk.getConnectionState();
    console.log('📡 Connection state:', state);

    console.log('\n🎉 Basic SDK functionality verified!');

  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error('Stack:', error.stack);
  }
}

// Run test
testSDKDirect().catch(console.error);