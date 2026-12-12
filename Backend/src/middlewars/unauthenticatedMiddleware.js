// import redisClient from "../Config/redisConfig.js";
import { redisClient } from "../config/redis.js";


const unauthenticatedRateLimiter = async (req, res, next) => {

    try {
        // await redisClient.del(`rate-limit:ip:${req.ip}`); // for deleting key galti se add ho gaya tha
        const key = `rate-limit:ip:${req.ip}`;

        const requestCount = await redisClient.incr(key);
        // console.log(requestCount)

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
    catch(err)
    {
        console.log("In unauthRateLimit",err.message);
        // res.statu(500).json({
        //     msg:"Internal Server Error"
        // });

         // If Redis fails, don't stop the entire application.
        next();
    }
}

export default unauthenticatedRateLimiter;