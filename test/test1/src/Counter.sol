// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "forge-std/Script.sol";

contract Spammer {
    uint256 public counter;
    
    function spam1M() external {
        unchecked {
            for (uint256 i = 0; i < 1000000; i++) {
                counter++;
            }
        }
    }
    
    // Smaller batch for testing gas limits
    function spamBatch(uint256 amount) external {
        unchecked {
            for (uint256 i = 0; i < amount; i++) {
                counter++;
            }
        }
    }
}

contract SpamScript is Script {
    function run() external {
        vm.startBroadcast();
        
        // Deploy the contract
        Spammer spammer = new Spammer();
        console.log("Spammer deployed at:", address(spammer));
        
        // Execute spam - start with smaller batch to test gas limits
        spammer.spamBatch{gas: 30000000}(100000); // 100k transactions first
        console.log("Counter after 100k:", spammer.counter());
        
        vm.stopBroadcast();
    }
}