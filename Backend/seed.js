import 'dotenv/config';
import bcrypt from 'bcrypt';
import { connectToMongoDB, disconnectFromMongoDB } from './src/config/database.js';
import User from './src/models/User.model.js';

const users = [
  { name: 'Asha Agent', email: 'agent1@demo.com', password: 'Agent@123', role: 'agent' },
  { name: 'Rahul Agent', email: 'agent2@demo.com', password: 'Agent@123', role: 'agent' },
  { name: 'Priya Customer', email: 'customer1@demo.com', password: 'Customer@123', role: 'customer' },
  { name: 'Amit Customer', email: 'customer2@demo.com', password: 'Customer@123', role: 'customer' },
];

await connectToMongoDB();

for (const { password, ...rest } of users) {
  const hashed = await bcrypt.hash(password, 10);
  // upsert: seed dobara chalane par duplicate nahi banega
  await User.updateOne(
    { email: rest.email },
    { $setOnInsert: { ...rest, password: hashed, emailVerified: true } },
    { upsert: true }
  );
}

console.log('Demo users ready');
await disconnectFromMongoDB();
