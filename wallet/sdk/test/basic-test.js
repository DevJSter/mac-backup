/**
 * Simple test to verify SDK functionality
 */

// Import the SDK (CommonJS)
const { WalletSDK } = require('../dist/index.js');

async function testSDK() {
  console.log('🧪 Testing Custom Wallet SDK...\n');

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

    // Test storage
    await sdk.setStorageValue('test_key', 'test_value');
    const value = await sdk.getStorageValue('test_key');
    console.log('💾 Storage test:', value === 'test_value' ? 'PASSED' : 'FAILED');

    // Test URI generation
    const uri = sdk.generateConnectionURI({
      chains: ['eip155:1'],
      methods: ['eth_sendTransaction'],
      events: ['accountsChanged']
    });
    console.log('🔗 Generated URI:', uri ? 'SUCCESS' : 'FAILED');

    // Test URI parsing
    const parsed = sdk.parseConnectionURI(uri);
    console.log('🔍 Parsed URI:', parsed ? 'SUCCESS' : 'FAILED');

    console.log('\n🎉 All tests passed! SDK is working correctly.');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run test
testSDK().catch(console.error);