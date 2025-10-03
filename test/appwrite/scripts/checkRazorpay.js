#!/usr/bin/env node
// scripts/checkRazorpay.js
// - Reads RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET from .env
// - Prints masked values and a safe curl command to test the credentials
// - If RAZORPAY_TEST=1 is set, makes a single test request to Razorpay to validate credentials

require('dotenv').config();
const https = require('https');

const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;

function mask(s) {
  if (!s) return '(missing)';
  if (s.length <= 6) return s.replace(/./g, '*');
  return s.slice(0, 3) + '...' + s.slice(-3);
}

console.log('\nRazorpay keys from .env:');
console.log('  RAZORPAY_KEY_ID:', mask(RAZORPAY_KEY_ID));
console.log('  RAZORPAY_KEY_SECRET:', mask(RAZORPAY_KEY_SECRET));

if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
  console.log('\nNo Razorpay credentials found. Add them to your .env file.');
  process.exit(0);
}

console.log('\nSafe test command (runs locally, does not expose keys here):');
console.log('  curl -u <KEY_ID>:<KEY_SECRET> "https://api.razorpay.com/v1/payments?count=1"');

if (process.env.RAZORPAY_TEST !== '1') {
  console.log('\nTo run a live test against Razorpay, set RAZORPAY_TEST=1 and run this script:');
  console.log('  RAZORPAY_TEST=1 node scripts/checkRazorpay.js');
  process.exit(0);
}

console.log('\nRunning live test against Razorpay (will use keys from .env)...\n');

const auth = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
const options = {
  hostname: 'api.razorpay.com',
  path: '/v1/payments?count=1',
  method: 'GET',
  headers: {
    'Authorization': `Basic ${auth}`,
    'User-Agent': 'checkRazorpay/1.0'
  }
};

const req = https.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => data += chunk);
  res.on('end', () => {
    console.log('HTTP', res.statusCode);
    try {
      const json = JSON.parse(data);
      console.log('Response:', JSON.stringify(json, null, 2));
    } catch (e) {
      console.log('Response body:', data);
    }
  });
});

req.on('error', (err) => {
  console.error('Request error:', err.message);
});

req.end();
