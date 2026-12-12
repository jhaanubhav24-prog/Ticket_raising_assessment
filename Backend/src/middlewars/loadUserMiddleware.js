import User from "../models/User.model.js";


const loadUserMiddleware = async (req, res, next) => {
    const id = req.userId;
    try {
        if (!id) {
            return res.status(401).json({
                msg: "Please Login again..."
            })
        }

        const existingUser = await User.findById(id);

        // Checking user exist or not
        if (!existingUser) {
            return res.status(404).json({
                msg: "User not found....."
            });
        }

        req.user = existingUser;

        next()
    }
    catch (err) {
        console.log("In loadUserMiddleware", err.message);
        res.status(500).json({
            msg: "Internal Server Error"
        })
    }
}

export default loadUserMiddleware;