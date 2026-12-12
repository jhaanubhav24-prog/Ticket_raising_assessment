import jwt from 'jsonwebtoken';
import { redisClient } from '../config/redis.js';
import tokenBlacklistKey from '../utils/tokenBlacklistKey.js';

const authMiddleware = async (req, res, next) => {

    const authorization = req.get("authorization"); // req ke header mein se authorization header ko get kar rahe hai, agar user ne token bheja hoga to
    let token;

    /// hume to token se matlab hai auth header bearre: token se aaye ,se aayi ya fir cookie se set kar denge
    if (authorization) {
        const bearerMatch = authorization.match(/^Bearer\s+(.+)$/i);

        if (!bearerMatch || !bearerMatch[1].trim()) {
            return res.status(401).json({
                msg: "Invalid authorization header"
            });
        }

        token = bearerMatch[1].trim();
    } else {
        token = req.cookies?.token;
    }

    if (!token) {
        return res.status(401).json({
            "msg": "Please login first"
        })
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);


        const key = tokenBlacklistKey(token);
        const blockedToken = await redisClient.get(key);
        if (blockedToken) {
            return res.status(401).json({
                ttl: await redisClient.ttl(key),
                message: "Please login again Token is invalid"
            });
        }

        req.userId = payload.id;
        req.tokenPayload = payload;
        req.token = token;

        next();
    }
    catch (err) {

        if (err.name === "JsonWebTokenError") {
            // Agar token change hua hai ya galat format mein hai
            console.log("Error: Token ke saath chhedkhani hui hai! (" + err.message + ")");
            return res.status(401).json({ msg: "Invalid token" });
        }
        else if (err.name === 'TokenExpiredError') {
            // Agar token expire ho gaya hai
            console.log("Error: Token expire ho chuka hai!");
            return res.status(401).json({ msg: "Token expired. Please login again." });
        }
        console.log("Error ", err.message);
        return res.status(500).json({
            msg: "Internal Server Error please relogin again...."
        });

    }

}

export default authMiddleware;