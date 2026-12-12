import { redisClient } from "../config/redis.js";


export const authenticateRateLimiting = async (req, res, next) => {
    try {
        const key = `auth-rate-limit:ip:${req.userId}`;
        const requestCount = await redisClient.incr(key);

        if (requestCount === 1) {
            await redisClient.expire(key, 120); // 120 second
        }

        if (requestCount > 10) {
            const remainingTime = await redisClient.ttl(key);

            return res.status(429).json({
                message: `Too many requests. Try again after ${remainingTime} seconds.`
            });
        }
        next();
    }
    catch (err) {
        console.log("In uthRateLimit", err.message);
        // res.statu(500).json({
        //     msg:"Internal Server Error"
        // });

        // If Redis fails, don't stop the entire application.
        next();
    }
}

