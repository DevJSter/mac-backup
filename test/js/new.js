const { fork } = require('child_process');
const { exec } = require('child_process');
const util = require('util');
const path = require('path');

// Promisify exec for async/await usage
const execPromise = util.promisify(exec);

// The command to run (same as before)
const command = 'cast send 0x5E8B3595be6Ad4a2a0558d0399D2D75f658b708F "spamBatch(uint256)" 30000 --rpc-url https://subnets.avax.network/thane/testnet/rpc --private-key 0x0c66d49033974db79272c6298e6c9c67cbff74b78658d2332277cf4147e66250 --gas-limit 9000000';

// Function to introduce a delay (in milliseconds)
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Check if this is a child process (based on command-line arg)
const isChild = process.argv[2] === '--child';

if (isChild) {
  // CHILD LOGIC: Run the infinite loop
  async function runInfiniteLoop() {
    while (true) {
      try {
        process.send('Executing command...'); // Send message to parent
        const { stdout, stderr } = await execPromise(command);
        process.send(`Output: ${stdout}`);
        if (stderr) process.send(`Error: ${stderr}`);
      } catch (error) {
        process.send(`Failed to execute command: ${error.message}`);
      }
      // Wait 1 second before the next execution (adjust as needed)
      await delay(1000);
    }
  }

  // Start the loop in child
  runInfiniteLoop();
} else {
  // PARENT LOGIC: Spawn three child processes
  const NUM_CHILDREN = 3;
  const children = [];

  // Function to spawn a child process (forking the same file with --child arg)
  function spawnChild() {
    const child = fork(path.resolve(__filename), ['--child']); // Fork this file with arg

    child.on('message', (message) => {
      console.log(`[Child ${child.pid}]: ${message}`);
    });

    child.on('error', (error) => {
      console.error(`[Child ${child.pid}] Error:`, error);
    });

    child.on('exit', (code) => {
      console.log(`[Child ${child.pid}] exited with code ${code}`);
      // Optional: Respawn if it crashes (uncomment if needed)
      // spawnChild();
    });

    return child;
  }

  // Spawn the children
  for (let i = 0; i < NUM_CHILDREN; i++) {
    const child = spawnChild();
    children.push(child);
    console.log(`Spawned child process ${i + 1} with PID ${child.pid}`);
  }

  // Handle main process exit (e.g., Ctrl+C) to kill children
  process.on('SIGINT', () => {
    console.log('Shutting down...');
    children.forEach(child => child.kill());
    process.exit();
  });
}
