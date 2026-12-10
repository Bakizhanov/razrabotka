require('dotenv').config();
const { MongoClient } = require('mongodb');
(async () => {
  const client = new MongoClient(process.env.MONGO_URL || 'mongodb://127.0.0.1:27017');
  try {
    await client.connect();
    const db = client.db(process.env.MONGO_DB || 'moviemanager');
    const logs = db.collection('native_demo');
    const { insertedId } = await logs.insertOne({ action: 'created', timestamp: new Date() });
    console.log('CREATE:', insertedId.toString());
    console.log('READ:', await logs.findOne({ _id: insertedId }));
    await logs.updateOne({ _id: insertedId }, { $set: { action: 'updated' } });
    console.log('UPDATE:', await logs.findOne({ _id: insertedId }));
    await logs.deleteOne({ _id: insertedId });
    console.log('DELETE:', await logs.findOne({ _id: insertedId }));
  } catch (e) { console.error(e.message); process.exitCode = 1; }
  finally { await client.close(); }
})();
