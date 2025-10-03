#!/bin/bash

# Block Spam Script - Sends multiple transactions rapidly to fill a block
# This is the proper way to stuff a block with multiple transactions

CONTRACT_ADDRESS="0xff4A7BaA5bDa4c383Adb62470d763D14F71e9e5F"  # Your deployed BlockStuffer contract
RPC_URL="https://subnets.avax.network/thane/testnet/rpc"
PRIVATE_KEY="0x0c66d49033974db79272c6298e6c9c67cbff74b78658d2332277cf4147e66250"

echo "🚀 Starting block spam attack..."
echo "Target: $CONTRACT_ADDRESS"
echo "Sending multiple transactions simultaneously..."

# Method 1: Rapid-fire transactions with different nonces
# This sends many transactions at once, they should land in the same block
for i in {1..10}; do
    echo "Sending transaction $i..."
    cast send $CONTRACT_ADDRESS "rapidFire()" \
        --rpc-url $RPC_URL \
        --private-key $PRIVATE_KEY \
        --gas-limit 500000 &
done

# Wait for all background processes to complete
wait

echo "✅ All transactions sent! Check the blockchain to see if they landed in the same block."
echo ""
echo "To check the results:"
echo "cast call $CONTRACT_ADDRESS \"totalTransactions()\" --rpc-url $RPC_URL"
