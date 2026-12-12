import User from "../models/User.model.js";

const isAgentMiddleware = async (req, res, next) => {

    const existUser = req.user;
    if (!existUser) {
        return res.status(404).json({
            msg: "User not found....."
        });
    }
    if (req.user?.role != "agent") {
        return res.status(403).json({ success: false, msg: 'Only agents can do this' });
    }
    next();
}

export default isAgentMiddleware;