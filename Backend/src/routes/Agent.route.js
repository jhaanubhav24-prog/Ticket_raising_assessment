import express from 'express';

import {
  createAgent, getAgents, getCustomers, getAllTickets, getTicketById,
  createTicketForCustomer, updateTicket, addComment,
} from '../controllers/agentController.js';

import authMiddleware from '../middlewars/authMiddleware.js';
import loadUserMiddleware from '../middlewars/loadUserMiddleware.js';
import { authenticateRateLimiting } from '../middlewars/authenticateRate-limiting.js';
import isAgentMiddleware from '../middlewars/isAgentMiddleware.js';

const agentRouter = express.Router();

// Is router ke har route par: login + agent role
agentRouter.use(authMiddleware, authenticateRateLimiting,loadUserMiddleware, isAgentMiddleware);

agentRouter.post('/agents', createAgent);
agentRouter.get('/agents', getAgents);
agentRouter.get('/customers', getCustomers);

agentRouter.get('/tickets', getAllTickets);
agentRouter.post('/tickets', createTicketForCustomer);
agentRouter.get('/tickets/:id', getTicketById);
agentRouter.patch('/tickets/:id', updateTicket);
agentRouter.post('/tickets/:id/comments', addComment);

export default agentRouter;
