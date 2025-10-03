// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "forge-std/Script.sol";

// This contract creates multiple separate transactions to fill up a block
contract BlockStuffer {
    event TransactionSpammed(uint256 indexed txNumber, uint256 gasUsed);
    
    uint256 public totalTransactions;
    mapping(uint256 => uint256) public transactionGasUsed;
    
    // Creates a gas-heavy operation to stuff the block
    function stuffBlock(uint256 iterations) external {
        uint256 startGas = gasleft();
        
        // Perform gas-heavy operations
        uint256 dummy;
        unchecked {
            for (uint256 i = 0; i < iterations; i++) {
                dummy += i * block.timestamp;
                if (i % 1000 == 0) {
                    // Write to storage occasionally to make it expensive
                    transactionGasUsed[totalTransactions] = startGas - gasleft();
                }
            }
        }
        
        totalTransactions++;
        uint256 gasUsed = startGas - gasleft();
        emit TransactionSpammed(totalTransactions, gasUsed);
    }
    
    // Simple increment function for rapid-fire transactions
    function rapidFire() external {
        totalTransactions++;
        emit TransactionSpammed(totalTransactions, 21000); // Approximate gas
    }
}

// Example target contract to batch execute against
contract Spammer {
    uint256 public counter;
    
    function spamBatch(uint256 amount) external {
        unchecked {
            for (uint256 i = 0; i < amount; i++) {
                counter++;
            }
        }
    }
    
    function increment() external {
        counter++;
    }
    
    function add(uint256 amount) external {
        counter += amount;
    }
}

contract BlockStuffingScript is Script {
    function run() external {
        vm.startBroadcast();
        
        // Deploy the block stuffer contract
        BlockStuffer blockStuffer = new BlockStuffer();
        console.log("BlockStuffer deployed at:", address(blockStuffer));
        
        // This will create ONE transaction that uses a lot of gas
        blockStuffer.stuffBlock(50000);
        console.log("Single heavy transaction executed");
        
        vm.stopBroadcast();
    }
}

// For multiple transactions in a single block, you need to use a script that sends
// many transactions rapidly using cast or a custom script outside of forge

// Example bash script to create multiple transactions:
/*
#!/bin/bash
CONTRACT_ADDRESS="YOUR_CONTRACT_ADDRESS"
RPC_URL="https://subnets.avax.network/thane/testnet/rpc"
PRIVATE_KEY="YOUR_PRIVATE_KEY"

# Send multiple transactions as fast as possible
for i in {1..10}; do
    cast send $CONTRACT_ADDRESS "rapidFire()" --rpc-url $RPC_URL --private-key $PRIVATE_KEY --gas-limit 100000 &
done
wait
*/

// Usage:
// 1. Deploy: forge script BlockStuffingScript --rpc-url YOUR_RPC --private-key YOUR_KEY --broadcast
// 2. For multiple transactions in one block, use the bash script approach shown above
