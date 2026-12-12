import 'dotenv/config'
import { createClient } from 'redis';

export const redisClient = createClient({
    username: 'default',
    password: process.env.REDIS_KEY,
    socket: {
        host: 'riddle-experience-chin-46347.db.redis.io',
        port: 15288
    }
});

redisClient.on('error', (err) => {
    console.error('Redis client error:', err);
});

export async function connectToRedis(){
    await redisClient.connect();
    console.log("Redis connect successfully");
}


