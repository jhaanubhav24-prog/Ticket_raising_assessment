import express from "express";

import { userRegister,login,logout,getMe } from "../controllers/userController.js";
import { createTicket,getMyTicketById,getMyTickets,addComment } from "../controllers/customerController.js";

// importing Middlewaere
import authMiddleware from "../middlewars/authMiddleware.js";
import unauthenticatedRateLimiter from "../middlewars/unauthenticatedMiddleware.js";
import { authenticateRateLimiting } from "../middlewars/authenticateRate-limiting.js";
import loadUserMiddleware from "../middlewars/loadUserMiddleware.js";
import isCustomerMiddleware from "../middlewars/isCustomerMiddleware.js";





const userRouter = express.Router();

// Public
userRouter.post('/register', unauthenticatedRateLimiter,userRegister);
userRouter.post('/login', unauthenticatedRateLimiter,login);

userRouter.get('/me',authMiddleware,authenticateRateLimiting,loadUserMiddleware,getMe);
userRouter.get('/logout',authMiddleware,authenticateRateLimiting,loadUserMiddleware,logout);


// Sirf customer: apne tickets

userRouter.post('/tickets', authMiddleware,authenticateRateLimiting,loadUserMiddleware,isCustomerMiddleware, createTicket);
userRouter.get('/tickets', authMiddleware,authenticateRateLimiting,loadUserMiddleware,isCustomerMiddleware, getMyTickets);
userRouter.get('/tickets/:id', authMiddleware,authenticateRateLimiting,loadUserMiddleware,isCustomerMiddleware, getMyTicketById);
userRouter.post('/tickets/:id/comments', authMiddleware,authenticateRateLimiting,loadUserMiddleware,isCustomerMiddleware, addComment);

export default userRouter;

