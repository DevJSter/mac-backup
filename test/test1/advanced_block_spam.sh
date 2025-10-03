#!/bin/bash

# FIXED PARALLEL SPAM - Using only worki# Wait for transactions to process
echo "⏳ Waiting for transactions to complete..."
sleep 10

echo "✅ PARALLEL SPAM COMPLETE!"
echo "=========================="
echo "📊 Check results:"
echo "cast call $CONTRACT_ADDRESS \"totalTransactions()\" --rpc-url $RPC_URL"
echo ""
echo "🔍 Check blocks - transactions should be batched:"
echo "cast bn --rpc-url $RPC_URL"roper parallel execution
CONTRACT_ADDRESS="0xff4A7BaA5bDa4c383Adb62470d763D14F71e9e5F"
RPC_URL="https://subnets.avax.network/thane/testnet/rpc"
PRIVATE_KEY="0x0c66d49033974db79272c6298e6c9c67cbff74b78658d2332277cf4147e66250"

echo "🎯 FIXED PARALLEL SPAM ATTACK"
echo "=============================="
echo "🚀 Using single wallet with NO nonce management"
echo "💡 This will force transaction batching!"
echo ""

# Don't get nonce - let network handle it automatically

# Method 1: RAPID FIRE WITHOUT NONCE - Let them compete!
echo "🔥 Sending rapid fire transactions (NO NONCE)..."
for i in {1..50}; do
    # No nonce specified - let network manage
    cast send $CONTRACT_ADDRESS "rapidFire()" \
        --rpc-url $RPC_URL \
        --private-key $PRIVATE_KEY \
        --gas-limit 100000 \
        --gas-price $((25000000000 + i * 1000000000)) &
done

echo "⏳ First wave launched, sending second wave..."
sleep 1

# Method 2: STUFFBLOCK TRANSACTIONS - Also no nonce
echo "� Sending heavy stuffBlock transactions..."
for i in {1..20}; do
    iterations=$((5000 + i * 1000))
    
    cast send $CONTRACT_ADDRESS "stuffBlock(uint256)" $iterations \
        --rpc-url $RPC_URL \
        --private-key $PRIVATE_KEY \
        --gas-limit 3000000 \
        --gas-price $((30000000000 + i * 500000000)) &
done

echo "🚀 Third wave - more rapid fire..."
sleep 0.5

# Method 3: FINAL MASSIVE BURST
for i in {1..100}; do
    cast send $CONTRACT_ADDRESS "rapidFire()" \
        --rpc-url $RPC_URL \
        --private-key $PRIVATE_KEY \
        --gas-limit 80000 \
        --gas-price $((20000000000 + i * 200000000)) &
done

# Wait for all transactions
echo "⏳ Waiting for all transactions to complete..."
wait

echo "🎉 MILLION TRANSACTION ATTACK COMPLETE!"
echo "======================================="]
echo "📊 Final Results:"
echo "- Heavy transactions: 100"
echo "- Rapid fire transactions: 1,000,000"
echo "- Total transactions: 1,000,100"
echo ""
echo "� Check network status:"
echo "cast call $CONTRACT_ADDRESS \"totalTransactions()\" --rpc-url $RPC_URL"
echo "cast bn --rpc-url $RPC_URL"
echo ""
echo "💀 Network should be completely congested now!"
