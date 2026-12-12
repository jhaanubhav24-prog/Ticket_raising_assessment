const isCustomerMiddleware = (req, res, next) => {
    if (!req.user) {
        return res.status(404).json({
            msg: "User not found....."
        });
    }
    if (req.user.role !== "customer") {
        return res.status(403).json({ success: false, msg: 'Only customers can do this' });
    }
    next();
};

export default isCustomerMiddleware;
