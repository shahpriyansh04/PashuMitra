/**
 * Script to fix phone index issue in Farmer collection
 * 
 * This script:
 * 1. Lists all indexes on the farmer collection
 * 2. Drops the old root-level 'phone' index if it exists
 * 3. Ensures the correct 'personal_details.phone' index exists
 * 
 * Run with: node scripts/fix_phone_index.js
 */

const mongoose = require('mongoose');
require('dotenv').config();

// Import the Farmer model to ensure it's registered
require('../models/Farmer');

async function fixPhoneIndex() {
  try {
    // Connect to MongoDB
    const connectionString = process.env.CONNECTION_STRING || process.env.MONGODB_URI || 'mongodb://localhost:27017/test';
    const dbName = process.env.DB_NAME;
    
    const connectOptions = dbName ? { dbName } : {};
    await mongoose.connect(connectionString, connectOptions);
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;
    const collection = db.collection('farmer');

    // List all current indexes
    console.log('\n📋 Current indexes on farmer collection:');
    const indexes = await collection.indexes();
    indexes.forEach(index => {
      console.log(`  - ${index.name}:`, JSON.stringify(index.key));
    });

    // Check if old root-level 'phone' index exists
    const phoneIndex = indexes.find(idx => 
      idx.key && idx.key.phone && !idx.key['personal_details.phone']
    );

    if (phoneIndex) {
      console.log(`\n⚠️  Found old root-level 'phone' index: ${phoneIndex.name}`);
      console.log('   Dropping old index...');
      await collection.dropIndex(phoneIndex.name);
      console.log('   ✅ Old index dropped successfully');
    } else {
      console.log('\n✅ No old root-level phone index found');
    }

    // Check if correct nested index exists
    const nestedPhoneIndex = indexes.find(idx => 
      idx.key && idx.key['personal_details.phone']
    );

    if (!nestedPhoneIndex) {
      console.log('\n📝 Creating index on personal_details.phone...');
      await collection.createIndex({ 'personal_details.phone': 1 }, { unique: true });
      console.log('   ✅ Index created successfully');
    } else {
      console.log('\n✅ Correct nested phone index already exists');
    }

    // List indexes again to confirm
    console.log('\n📋 Updated indexes:');
    const updatedIndexes = await collection.indexes();
    updatedIndexes.forEach(index => {
      console.log(`  - ${index.name}:`, JSON.stringify(index.key));
    });

    // Check for documents with null phone values
    console.log('\n🔍 Checking for documents with null phone values...');
    const nullPhoneDocs = await collection.countDocuments({
      $or: [
        { phone: null },
        { 'personal_details.phone': null },
        { 'personal_details.phone': { $exists: false } }
      ]
    });
    
    if (nullPhoneDocs > 0) {
      console.log(`   ⚠️  Found ${nullPhoneDocs} document(s) with null phone values`);
      console.log('   Consider cleaning these up manually if they are test/duplicate records');
    } else {
      console.log('   ✅ No documents with null phone values found');
    }

    console.log('\n✅ Index fix completed!');
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error fixing indexes:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

fixPhoneIndex();

