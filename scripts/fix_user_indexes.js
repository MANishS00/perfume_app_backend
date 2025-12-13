const mongoose = require('mongoose');
const path = require('path');

// Ensure models can be required relative to project root
const root = path.resolve(__dirname, '..');
require('module').Module._initPaths();
process.env.NODE_PATH = root;

const User = require('../models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/test';

async function main() {
  console.log('Connecting to', MONGO_URI);
  await mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

  const indexes = await User.collection.indexes();
  console.log('Current indexes on users:');
  indexes.forEach(i => console.log('-', i.name, JSON.stringify(i.key)));

  const hasMobileIndex = indexes.find(i => i.key && (i.key.mobile === 1 || i.key.mobile === -1));
  const dropMobile = process.argv.includes('--dropMobileIndex');
  const cleanupMobile = process.argv.includes('--cleanupMobile');

  if (hasMobileIndex) {
    console.log('Found mobile index:', hasMobileIndex.name);
    if (dropMobile) {
      console.log('Dropping index', hasMobileIndex.name);
      await User.collection.dropIndex(hasMobileIndex.name);
      console.log('Dropped.');
    } else {
      console.log('Run with --dropMobileIndex to drop this index.');
    }
  } else {
    console.log('No mobile index found.');
  }

  if (cleanupMobile) {
    console.log('Cleaning up documents where `mobile` is null...');
    const result = await User.updateMany({ mobile: null }, { $unset: { mobile: '' } });
    console.log('Modified documents:', result.modifiedCount);
  }

  await mongoose.disconnect();
  console.log('Done.');
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
