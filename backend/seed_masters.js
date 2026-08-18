/**
 * seed_masters.js
 * Inserts the initial DealerMaster and UserMaster records into MongoDB.
 * Run once: node backend/seed_masters.js
 */

const mongoose   = require('mongoose');
const connectDB  = require('./db');
const UserMaster = require('./models/UserMaster');
const DealerMaster = require('./models/DealerMaster');

async function seed() {
  await connectDB();

  // ── Dealer ──────────────────────────────────────────────────────────────────
  const dealerData = {
    dealerid:    '1',
    dealername:  'Ganesh Restaurant (Lalkothi Wale)',
    address:     'S-48, Nursery Circle, Vaishali Nagar Yojna, Jaipur - 302021',
    fssainumber: '12226026000736',
    phonenumber: '9359424804'
  };

  const existingDealer = await DealerMaster.findOne({ dealerid: dealerData.dealerid });
  if (existingDealer) {
    console.log('⚠️  Dealer already exists, skipping insert:', dealerData.dealerid);
  } else {
    await DealerMaster.create(dealerData);
    console.log('✅ Dealer inserted:', dealerData.dealername);
  }

  // ── User ─────────────────────────────────────────────────────────────────────
  const userData = {
    userid:      '1',
    dealerid:    '1',
    username:    'Nitin',
    password:    'Nitin@777',
    fullname:    'Nitin Kumawat',
    phonenumber: '9359424804',
    isactive:    true
  };

  const existingUser = await UserMaster.findOne({ username: userData.username });
  if (existingUser) {
    console.log('⚠️  User already exists, skipping insert:', userData.username);
  } else {
    await UserMaster.create(userData);
    console.log('✅ User inserted:', userData.username);
  }

  console.log('\n🎉 Seed complete!');
  process.exit(0);
}

seed().catch(err => {
  console.error('❌ Seed error:', err.message);
  process.exit(1);
});
