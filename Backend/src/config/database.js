import 'dotenv/config'
import mongoose from 'mongoose'


export async function connectToMongoDB() {
  try {
    await mongoose.connect(process.env.MONGO_DB_URI);
    console.log("You successfully connected to MongoDB!");
    return mongoose;
  } catch (err) {
    console.error("Error in mongodb connection", err);
    throw err;
  }
}

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  await mongoose.connection.close();
}