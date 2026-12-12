import User from "../models/User.model.js";
import bcrypt from "bcrypt";


// importing vaildators
import { registerSchema, loginSchema } from "../validators/auth.validate.js";


// import jwt
import createToken from "../utils/createToken.js";
import { cookieOptions } from "../utils/cookieOptions.js";
import { redisClient } from "../config/redis.js";
import tokenBlacklistKey from "../utils/tokenBlacklistKey.js";



const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });


export const userRegister = async (req, res) => {

    try {
        // 1. Validate request body
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                msg: "Please provide name, email and password"
            });
        }

        const result = registerSchema.safeParse(req.body);

        if (!(result.success)) {
            return res.status(400).json({
                success: false,
                errors: result.error.issues[0].message,

            })
        }

        const { name, email, password } = result.data;

        // 3. Existing User
        const checkExistingUser = await User.findOne({ email });

        if (checkExistingUser) {
            return res.status(400).json({
                success: false,
                msg: "Unable to register with the provided details. Please try again."
            });
        }

        // 4. Hash Password
        const hashedPassword = await bcrypt.hash(password, 10);

        // 5. Creating new User
        const newUser = await User.create({
            name, email, password: hashedPassword, role: "customer"
        });

        const token = createToken(newUser._id, newUser.name, newUser.email, newUser.role);

        // 7. Set cookie
        res.cookie('token', token, cookieOptions);

        res.status(201).json({
            success: true,
            id: newUser._id,
            email: newUser.email,
            name,
            role: newUser.role
        });

    }
    catch (err) {
        console.log("Error in userRegister catch ==> ", err);
        if (err.code === 11000) {
            return res.status(409).json({
                success: false,
                msg: "Unable to register with the provided details. Please try again."
            });
        }
        res.status(500).json({
            msg: "Internal Server Error"
        });
    }
}


export const login = async (req, res) => {

    try {
        // 1. Validate request body
        if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
            return res.status(400).json({
                success: false,
                msg: "Please provide email and password"
            });
        }

        const result = loginSchema.safeParse(req.body);

        if (!(result.success)) {
            return res.status(400).json({
                success: false,
                errors: result.error.issues[0].message,

            })
        }

        const { email, password } = result.data;

        // 3. Existing User
        const checkExistingUser = await User.findOne({ email }).select("+password");

        if (!(checkExistingUser)) {
            return res.status(400).json({
                success: false,
                msg: "Username or Password is invalid"
            });
        }

        const userHashedPassowrd = checkExistingUser.password;

        // 4. COmpariong password
        const isMatch = await bcrypt.compare(password, userHashedPassowrd);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                msg: "Username or Password is invalid"
            });
        }


        // 5. Creating JWT TOKEN
        const token = createToken(checkExistingUser._id, checkExistingUser.name, email, checkExistingUser.role);
        res.cookie('token', token, cookieOptions);

        // 6. Sending response
        return res.status(200).json({
            success: true,
            id: checkExistingUser._id,
            name: checkExistingUser.name,
            email: checkExistingUser.email
        })


    }
    catch (err) {
        console.log("Error in userLogin catch ==> ", err);
        res.status(500).json({
            msg: "Internal Server Error"
        });
    }
}
// POST /api/user/logout
export const logout = async (req, res) => {

    try {
        const key = tokenBlacklistKey(req.token);
        await redisClient.set(key, "INVALID");
        await redisClient.expireAt(key, req.tokenPayload.exp);
        res.clearCookie('token', cookieOptions);
        return res.status(200).json({ success: true, msg: 'Logged out' });
    } catch (err) {
        console.log("Error in userLogout catch ==> ", err);
        return res.status(500).json({ success: false, msg: "Internal Server Error" });
    }
};


// GET /api/user/me  (frontend refresh par yahin se role/naam pata karega)
export const getMe = (req, res) => {
  res.status(200).json({ success: true, user: publicUser(req.user) });
};