const mongoose = require('mongoose');

let isMongoConnected = false;
let connectPromise = null;

async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    isMongoConnected = true;
    return true;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log('[DB] MONGODB_URI not set. Using persistent local JSON store (server/data/store.json).');
    isMongoConnected = false;
    return false;
  }

  if (!connectPromise) {
    connectPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 3000,
      })
      .then(async () => {
        isMongoConnected = true;
        console.log(`[DB] Connected to MongoDB: ${mongoose.connection.name}`);
        // Clean up legacy unique index from pre-auth version if present
        try {
          const col = mongoose.connection.db.collection('userprofiles');
          const indexes = await col.indexes();
          if (indexes.some((i) => i.name === 'profileKey_1')) {
            await col.dropIndex('profileKey_1');
            console.log('[DB] Dropped legacy index profileKey_1 from userprofiles');
          }
          await col.deleteMany({ userId: { $exists: false } });
        } catch {
          // collection may not exist yet on fresh DB
        }
        return true;
      })
      .catch((err) => {
        isMongoConnected = false;
        connectPromise = null;
        console.warn(`[DB] MongoDB unreachable (${err.message}). Falling back to local JSON store.`);
        return false;
      });
  }

  return connectPromise;
}

function getDbMode() {
  return isMongoConnected && mongoose.connection.readyState === 1 ? 'mongodb' : 'json-fallback';
}

module.exports = { connectDatabase, getDbMode };
