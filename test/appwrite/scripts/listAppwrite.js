#!/usr/bin/env node

// Script: scripts/listAppwrite.js
// Description: Connects to your Appwrite project and lists databases, collections, buckets, files, and users.

require('dotenv').config();
const { Client, Databases, Storage, Users } = require('appwrite');

(async () => {
  const client = new Client()
    .setEndpoint(process.env.VITE_APPWRITE_URL)
    .setProject(process.env.VITE_APPWRITE_PROJECT_ID);

  const databases = new Databases(client);
  const storage = new Storage(client);
  const usersService = new Users(client);

  console.log('\n=== Databases ===');
  const dbs = await databases.list();
  for (const db of dbs.databases) {
    console.log(`- [DB] ${db.$id}: ${db.name}`);
    const cols = await databases.listCollections(db.$id);
    for (const col of cols.collections) {
      console.log(`  • [Collection] ${col.$id}: ${col.name}`);
    }
  }

  console.log('\n=== Buckets ===');
  const buckets = await storage.listBuckets();
  for (const bucket of buckets.buckets) {
    console.log(`- [Bucket] ${bucket.$id}: ${bucket.name}`);
    const files = await storage.listFiles(bucket.$id);
    for (const file of files.files) {
      console.log(`  • [File] ${file.$id}: ${file.name}`);
    }
  }

  console.log('\n=== Users ===');
  const usersList = await usersService.list();
  for (const user of usersList.users) {
    console.log(`- [User] ${user.$id}: ${user.name || user.email}`);
  }

})().catch(error => {
  console.error('Error:', error.message);
  process.exit(1);
});
