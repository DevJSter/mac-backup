#!/usr/bin/env node

// Script: scripts/listAppwrite.js
// Description: Connects to your Appwrite project and lists databases, collections, buckets, files, and users.

require('dotenv').config();
const { Client, Databases, Storage, Account } = require('appwrite');

/*
  Updated script notes:
  - The installed Appwrite SDK in this environment exposes Databases.listDocuments and Storage.listFiles
    but not a `Users` constructor or methods to list all buckets/databases without admin credentials.
  - This script will:
    * Read known IDs from .env (DATABASE_ID, EVENT_COLLECTION_ID, USER_COLLECTION_ID, BUCKET_ID)
    * Try to list documents from the configured collections (limited to 10 samples)
    * Try to list files in the configured bucket
  - If your project requires an API key for server/admin calls, set `APPWRITE_API_KEY` in .env and the script
    will attach it to the client as .setKey(...)
*/

(async () => {
  const {
    VITE_APPWRITE_URL,
    VITE_APPWRITE_PROJECT_ID,
    VITE_APPWRITE_DATABASE_ID,
    VITE_APPWRITE_EVENT_COLLECTION_ID,
    VITE_APPWRITE_USER_COLLECTION_ID,
    VITE_APPWRITE_BUCKET_ID,
    APPWRITE_API_KEY,
  } = process.env;

  if (!VITE_APPWRITE_URL || !VITE_APPWRITE_PROJECT_ID) {
    console.error('Missing VITE_APPWRITE_URL or VITE_APPWRITE_PROJECT_ID in .env');
    process.exit(1);
  }

  const client = new Client()
    .setEndpoint(VITE_APPWRITE_URL)
    .setProject(VITE_APPWRITE_PROJECT_ID);

  if (APPWRITE_API_KEY) {
    client.setKey(APPWRITE_API_KEY);
  }

  const databases = new Databases(client);
  const storage = new Storage(client);
  const account = new Account(client);

  console.log('\n=== Appwrite overview for project', VITE_APPWRITE_PROJECT_ID, '===');

  // Helper to list documents from a given collection id
  async function tryListDocuments(name, databaseId, collectionId) {
    if (!databaseId || !collectionId) {
      console.log(`- Skipping ${name}: missing DATABASE_ID or collection id`);
      return;
    }
    try {
      const res = await databases.listDocuments(databaseId, collectionId, []);
      console.log(`\n- [${name}] collection ${collectionId} — total documents: ${res.total || (res.documents && res.documents.length) || 0}`);
      const docs = res.documents || [];
      for (let i = 0; i < Math.min(10, docs.length); i++) {
        const d = docs[i];
        console.log(`  • ${d.$id} ${d.$createdAt ? '(' + d.$createdAt + ')' : ''} -> ${JSON.stringify(d, null, 0).slice(0, 200)}`);
      }
      if (docs.length > 10) console.log(`  ...and ${docs.length - 10} more`);
    } catch (err) {
      console.log(`  ! Failed to list documents for ${name}:`, err.message || err);
    }
  }

  // Try listing the provided collections
  await tryListDocuments('Events', VITE_APPWRITE_DATABASE_ID, VITE_APPWRITE_EVENT_COLLECTION_ID);
  await tryListDocuments('Users', VITE_APPWRITE_DATABASE_ID, VITE_APPWRITE_USER_COLLECTION_ID);

  // Try listing files in a specific bucket
  if (!VITE_APPWRITE_BUCKET_ID) {
    console.log('\n- No VITE_APPWRITE_BUCKET_ID provided, skipping bucket listing');
  } else {
    try {
      const filesRes = await storage.listFiles(VITE_APPWRITE_BUCKET_ID);
      const files = filesRes.files || [];
      console.log(`\n- [Bucket] ${VITE_APPWRITE_BUCKET_ID} — files: ${files.length}`);
      for (let i = 0; i < Math.min(20, files.length); i++) {
        const f = files[i];
        console.log(`  • ${f.$id}: ${f.name} (${f.$createdAt || 'unknown'})`);
      }
      if (files.length > 20) console.log(`  ...and ${files.length - 20} more`);
    } catch (err) {
      console.log('  ! Failed to list files for bucket:', err.message || err);
    }
  }

  // Optional: try fetching account info if API key is present
  if (APPWRITE_API_KEY) {
    try {
      const info = await account.get();
      console.log('\n- Account.get() succeeded (using API key)');
      console.log(`  • current project account id: ${info.$id || 'n/a'}`);
    } catch (err) {
      console.log('  ! account.get() failed:', err.message || err);
    }
  } else {
    console.log('\n- No APPWRITE_API_KEY set; admin endpoints (list all databases/users/teams) may be unavailable');
  }

  console.log('\nDone.');

})().catch(error => {
  console.error('Error:', error && error.message ? error.message : error);
  process.exit(1);
});
