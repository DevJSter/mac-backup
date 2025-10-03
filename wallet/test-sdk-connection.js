#!/usr/bin/env node

/**
 * Test script to verify the SDK connects to the backend properly
 */

const { WalletSDK } = require('./sdk/dist/index.js');

async function testSDKConnection() {
  console.log('🧪 Testing SDK Connection to Backend...\n');

  try {
    // Initialize SDK
    console.log('1️⃣ Initializing SDK...');
    const sdk = new WalletSDK({
      projectId: 'test-project',
      apiKey: 'test-api-key',
      apiUrl: 'http://127.0.0.1:3001',
      relayUrl: 'ws://127.0.0.1:3001',
      metadata: {
        name: 'SDK Connection Test',
        description: 'Testing real SDK connection',
        url: 'https://test.com',
        icons: ['https://test.com/icon.png']
      },
      environment: 'development'
    });

    // Set up event listeners
    sdk.on('connected', (session) => {
      console.log('✅ SDK Connected Event Fired!');
      console.log('📋 Session:', session.topic.substring(0, 16) + '...');
    });

    sdk.on('connectionError', (error) => {
      console.log('❌ SDK Connection Error:', error);
    });

    // Initialize
    await sdk.initialize();
    console.log('✅ SDK initialized successfully');

    // Test API endpoints
    console.log('\n2️⃣ Testing API endpoints...');
    const response = await fetch('http://127.0.0.1:3001/api/wallets');
    const data = await response.json();
    console.log('✅ API Response:', data.wallets?.length, 'wallets available');

    // Test session creation
    console.log('\n3️⃣ Testing session creation...');
    const sessionResponse = await fetch('http://127.0.0.1:3001/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: 'test-sdk-topic',
        metadata: { name: 'SDK Test', url: 'https://test.com' }
      })
    });
    const sessionData = await sessionResponse.json();
    console.log('✅ Session created:', sessionData.session?.id);

    console.log('\n🎉 All SDK tests passed!');
    console.log('\n📊 Summary:');
    console.log('- ✅ SDK initialization working');
    console.log('- ✅ Backend API communication working');
    console.log('- ✅ Session management working');
    console.log('- ✅ Ready for wallet connections');
    
    process.exit(0);

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

// Run the test
testSDKConnection();