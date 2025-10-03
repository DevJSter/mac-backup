// src/services/ethersService.js
import { ethers } from 'ethers';

// Connect to the Ethereum network using Alchemy
const provider = new ethers.providers.JsonRpcProvider("https://eth-mainnet.g.alchemy.com/v2/hArYCRb37lmkWRshxVojE");

// Function to get the latest block number
export async function getLatestBlock() {
  try {
    const blockNumber = await provider.getBlockNumber();
    console.log('Latest Block Number:', blockNumber);
    return blockNumber;
  } catch (error) {
    console.error('Error fetching block number:', error);
  }
}