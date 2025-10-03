/**
 * SDK EXAMPLE - Basic usage demonstration
 */

import { WalletSDK } from '../src/index';

async function basicExample() {
  console.log('🚀 Starting Custom Wallet SDK Example...\n');

  // Initialize SDK
  const sdk = new WalletSDK({
    projectId: 'demo-project-123',
    relayUrl: 'wss://relay.example.com',
    apiUrl: 'https://api.example.com',
    apiKey: 'demo-api-key-456',
    metadata: {
      name: 'Demo DApp',
      description: 'A demonstration of the custom wallet SDK',
      url: 'https://demo-dapp.com',
      icons: ['https://demo-dapp.com/icon.png']
    }
  });

  console.log('⚙️ SDK Configuration:');
  console.log('- Project ID:', sdk.getConfig().projectId);
  console.log('- Relay URL:', sdk.getConfig().relayUrl);
  console.log('- API URL:', sdk.getConfig().apiUrl);
  console.log('- DApp Name:', sdk.getConfig().metadata.name);
  console.log('');

  try {
    // Initialize SDK
    console.log('🔧 Initializing SDK...');
    await sdk.initialize();
    console.log('✅ SDK initialized successfully\n');

    // Get SDK status
    const status = sdk.getConnectionState();
    console.log('📊 SDK Status:', status);
    console.log('');

    // Simulate connection request
    console.log('🔗 Attempting wallet connection...');
    
    const connectOptions = {
      chains: ['eip155:1', 'eip155:137'], // Ethereum and Polygon
      methods: [
        'eth_sendTransaction',
        'eth_signTransaction',
        'eth_sign',
        'personal_sign',
        'eth_signTypedData'
      ],
      events: ['accountsChanged', 'chainChanged']
    };

    // Note: In a real scenario, this would open a wallet app or show QR code
    const session = await sdk.connect(connectOptions);
    
    if (session) {
      console.log('✅ Connection successful!');
      console.log('- Topic:', session.topic);
      console.log('- Peer:', session.peer.metadata.name);
      console.log('- Chains:', session.permissions.blockchain);
      console.log('- Methods:', session.permissions.jsonrpc.methods);
      console.log('- Expiry:', new Date(session.expiry));
    }

  } catch (error) {
    console.error('❌ SDK Error:', error);
  }

  console.log('\n🏁 Example completed');
}

async function storageExample() {
  console.log('\n📦 Testing Storage Functionality...');

  const sdk = new WalletSDK({
    projectId: 'storage-test-789',
    relayUrl: 'wss://relay.example.com',
    apiUrl: 'https://api.example.com',
    apiKey: 'storage-test-key'
  });

  await sdk.initialize();

  // Test storage operations
  console.log('💾 Testing storage operations...');
  
  // Set custom values
  await sdk.setStorageValue('user_preference', 'dark_mode');
  await sdk.setStorageValue('last_connected_wallet', 'metamask');
  
  // Get values
  const preference = await sdk.getStorageValue('user_preference');
  const lastWallet = await sdk.getStorageValue('last_connected_wallet');
  
  console.log('- User Preference:', preference);
  console.log('- Last Wallet:', lastWallet);
  
  // Get storage info
  const storageInfo = await sdk.getStorageInfo();
  console.log('- Storage Info:', storageInfo);
  
  console.log('✅ Storage test completed\n');
}

async function deepLinkExample() {
  console.log('🔗 Testing Deep Link Functionality...');

  const sdk = new WalletSDK({
    projectId: 'deeplink-test-999',
    relayUrl: 'wss://relay.example.com',
    apiUrl: 'https://api.example.com',
    apiKey: 'deeplink-test-key'
  });

  await sdk.initialize();

  // Generate connection URI
  const uri = sdk.generateConnectionURI({
    chains: ['eip155:1'],
    methods: ['eth_sendTransaction'],
    events: ['accountsChanged']
  });

  console.log('- Generated URI:', uri.slice(0, 60) + '...');
  console.log('- Custom Scheme:', sdk.getCustomScheme());
  
  // Parse the URI back
  const parsed = sdk.parseConnectionURI(uri);
  console.log('- Parsed Data:', parsed ? 'Valid' : 'Invalid');
  
  console.log('✅ Deep link test completed\n');
}

// Run examples
async function runExamples() {
  try {
    await basicExample();
    await storageExample();
    await deepLinkExample();
  } catch (error) {
    console.error('Example failed:', error);
  }
}

// Run if called directly
if (require.main === module) {
  runExamples().catch(console.error);
}

export { runExamples };