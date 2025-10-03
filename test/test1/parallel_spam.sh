#!/bin/bash

# MULTI-WALLET PARALLEL SPAM - Creates true transaction batching
CONTRACT_ADDRESS="0xff4A7BaA5bDa4c383Adb62470d763D14F71e9e5F"
RPC_URL="https://subnets.avax.network/thane/testnet/rpc"

# We'll use the main wallet for simplicity, but send many transactions simultaneously
MAIN_WALLET="0x0c66d49033974db79272c6298e6c9c67cbff74b78658d2332277cf4147e66250"

echo "🎯 PARALLEL TRANSACTION SPAM ATTACK"
echo "===================================="
echo "🚀 Sending transactions WITHOUT nonce management"
echo "💡 This forces transactions to compete and batch together!"
echo ""

# Function to send massive parallel bursts
send_burst() {
    local burst_num=$1
    local burst_size=$2
    
    echo "💥 BURST $burst_num: Launching $burst_size transactions simultaneously..."
    
    for i in $(seq 1 $burst_size); do
        # Key insight: Don't specify nonce, let them compete!
        cast send $CONTRACT_ADDRESS "rapidFire()" \
            --rpc-url $RPC_URL \
            --private-key $MAIN_WALLET \
            --gas-limit 100000 \
            --gas-price $((25000000000 + RANDOM % 10000000000)) &  # Random gas price for competition
            
        # Send stuffBlock transactions mixed in
        if (( i % 10 == 0 )); then
            cast send $CONTRACT_ADDRESS "stuffBlock(uint256)" $((10000 + RANDOM % 20000)) \
                --rpc-url $RPC_URL \
                --private-key $MAIN_WALLET \
                --gas-limit 3000000 \
                --gas-price $((30000000000 + RANDOM % 10000000000)) &
        fi
    done
}

# Execute multiple bursts
echo "🔥 Starting massive parallel spam..."

# Burst 1: Quick light transactions
send_burst 1 50
sleep 1

# Burst 2: Mixed heavy and light
send_burst 2 30  
sleep 1

# Burst 3: Final massive burst
send_burst 3 100
sleep 1

# Additional rapid fire without any delays
echo "🚀 FINAL ASSAULT: Sending 200 transactions with zero delays..."
for i in {1..200}; do
    cast send $CONTRACT_ADDRESS "rapidFire()" \
        --rpc-url $RPC_URL \
        --private-key $MAIN_WALLET \
        --gas-limit 80000 \
        --gas-price $((20000000000 + i * 1000000000)) &  # Increasing gas price
done

echo "⏳ Waiting for all transactions to process..."
sleep 10

echo "✅ PARALLEL SPAM COMPLETE!"
echo "=========================="
echo "📊 Check results:"
echo "cast call $CONTRACT_ADDRESS \"totalTransactions()\" --rpc-url $RPC_URL"
echo ""
echo "🔍 Check recent blocks (many transactions should be in same blocks):"
echo "cast bn --rpc-url $RPC_URL"
echo ""
echo "💀 Network congestion achieved through parallel execution!"
