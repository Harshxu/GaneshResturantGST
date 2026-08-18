/**
 * migrate_and_map.js
 * 1. Syncs existing tables into `dealertablemapping` collection with dealerid = "1"
 * 2. Updates existing records with dealerid = "1", userid = "1", username = "Nitin"
 * 3. Updates existing dishes with dealerid = "1"
 */

const mongoose           = require('mongoose');
const connectDB          = require('./db');
const Table              = require('./models/Table');
const DealerTableMapping = require('./models/DealerTableMapping');
const Record             = require('./models/Record');
const Dish               = require('./models/Dish');

async function migrate() {
  await connectDB();

  console.log('🔄 Starting data migration & dealer mapping...');

  // 1. Map existing tables to dealerid = '1'
  const tables = await Table.find();
  let tableCount = 0;
  for (const t of tables) {
    await DealerTableMapping.findOneAndUpdate(
      { tableId: t.tableId, dealerid: '1' },
      { tableId: t.tableId, dealerid: '1', name: t.name, capacity: t.capacity || 4, active: t.active !== false },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    tableCount++;
  }
  console.log(`✅ ${tableCount} tables mapped to dealerid "1" in dealertablemapping collection.`);

  // 2. Update existing records with dealerid = '1', userid = '1', username = 'Nitin'
  const recRes = await Record.updateMany(
    { $or: [{ dealerid: { $exists: false } }, { dealerid: '' }] },
    { $set: { dealerid: '1', userid: '1', username: 'Nitin' } }
  );
  console.log(`✅ ${recRes.modifiedCount} records updated with dealerid & user info.`);

  // 3. Update existing dishes with dealerid = '1'
  const dishRes = await Dish.updateMany(
    { $or: [{ dealerid: { $exists: false } }, { dealerid: '' }] },
    { $set: { dealerid: '1' } }
  );
  console.log(`✅ ${dishRes.modifiedCount} dishes updated with dealerid "1".`);

  console.log('\n🎉 Migration completed successfully!');
  process.exit(0);
}

migrate().catch(err => {
  console.error('❌ Migration error:', err.message);
  process.exit(1);
});
