// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract MinimalGasTest {
    // Use packed storage for maximum efficiency
    uint256 private packedData;
    
    // Event for tracking (optional - remove to save more gas)
    event BatchToggle(uint256 count, uint256 gasUsed);
    
    // ULTRA MINIMAL: Single toggle (21k + ~5k gas = ~26k total)
    function toggle() external {
        assembly {
            let current := sload(0)
            sstore(0, xor(current, 1))
        }
    }
    
    // BATCH TOGGLE: Multiple toggles in single transaction
    function batchToggle(uint256 count) external {
        assembly {
            let slot := 0
            let current := sload(slot)
            
            // XOR count times (odd count = flip, even count = same)
            let result := xor(current, and(count, 1))
            sstore(slot, result)
        }
    }
    
    // MINIMAL BATCH: No events, pure assembly
    function minimalBatch(uint256 count) external {
        assembly {
            let current := sload(0)
            sstore(0, xor(current, and(count, 1)))
        }
    }
    
    // LOOP TOGGLE: Actual loop for testing gas vs count
    function loopToggle(uint256 iterations) external {
        assembly {
            let slot := 0
            let current := sload(slot)
            
            for { let i := 0 } lt(i, iterations) { i := add(i, 1) } {
                current := xor(current, 1)
            }
            
            sstore(slot, current)
        }
    }
    
    // MULTI-STORAGE: Use multiple storage slots to consume more gas
    function multiSlotToggle(uint256 slots) external {
        assembly {
            for { let i := 0 } lt(i, slots) { i := add(i, 1) } {
                let current := sload(i)
                sstore(i, xor(current, 1))
            }
        }
    }
    
    // GAS BURNER: Consume specific amount of gas
    function burnGas(uint256 targetGas) external {
        uint256 startGas = gasleft();
        
        assembly {
            let slot := 0
            let current := sload(slot)
            
            // Burn gas with dummy operations
            for { let i := 0 } lt(i, targetGas) { i := add(i, 100) } {
                let dummy := add(current, i)
                dummy := mul(dummy, 2)
                dummy := div(dummy, 2)
            }
            
            sstore(slot, xor(current, 1))
        }
        
        uint256 gasUsed = startGas - gasleft();
        emit BatchToggle(targetGas, gasUsed);
    }
    
    // NOOP: Do nothing (measure base transaction cost)
    function noop() external pure {
        // Literally do nothing
    }
    
    // Get current state
    function getState() external view returns (uint256) {
        return packedData;
    }
    
    // Get multiple states (for multi-slot testing)
    function getStates(uint256 count) external view returns (uint256[] memory) {
        uint256[] memory states = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            assembly {
                let value := sload(i)
                mstore(add(add(states, 0x20), mul(i, 0x20)), value)
            }
        }
        return states;
    }
}