import User from '../models/User.model.js';
import Ticket from '../models/Ticket.js';
import bcrypt from 'bcrypt';
import { registerSchema } from '../validators/auth.validate.js';
import { createTicketSchema, updateTicketSchema, listQuerySchema, idParamSchema } from '../validators/ticket.validate.js';
import { commentBodySchema } from '../validators/comment.validate.js';
// import { sendMail } from '../utils/mailer.js';

export const createAgent = async (req, res) => {
  const result = registerSchema.safeParse(req.body ?? {});
  if (!result.success) {
    return res.status(400).json({ success: false, msg: result.error.issues[0].message });
  }

  try {
    const { name, email, password } = result.data;
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({ success: false, msg: 'Unable to create agent with the provided details.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const agent = await User.create({ name, email, password: hashedPassword, role: 'agent' });

    return res.status(201).json({
      success: true,
      agent: { id: agent._id, name: agent.name, email: agent.email, role: agent.role },
    });
  } catch (err) {
    console.log('Error in createAgent ==> ', err);
    if (err.code === 11000) {
      return res.status(409).json({ success: false, msg: 'Unable to create agent with the provided details.' });
    }
    return res.status(500).json({ success: false, msg: 'Internal Server Error' });
  }
};

// GET /api/agent/agents  (assign dropdown ke liye)
export const getAgents = async (req, res) => {
  try {
    const agents = await User.find({ role: 'agent' }).select('name email');
    res.status(200).json({ success: true, agents });
  } catch (err) {
    console.log('Error in getAgents ==> ', err);
    res.status(500).json({ success: false, msg: 'Internal Server Error' });
  }
};

// GET /api/agent/customers  (ticket banate waqt customer chunne ke liye)
export const getCustomers = async (req, res) => {
  try {
    const customers = await User.find({ role: 'customer' }).select('name email');
    res.status(200).json({ success: true, customers });
  } catch (err) {
    console.log('Error in getCustomers ==> ', err);
    res.status(500).json({ success: false, msg: 'Internal Server Error' });
  }
};

// GET /api/agent/tickets?status=&priority=&category=&assignee=&q=&page=&limit=
// assignee = <agentId> | me | unassigned (triage queue)
export const getAllTickets = async (req, res) => {
  try {
    const result = listQuerySchema.safeParse(req.query);
    if (!result.success) {
      return res.status(400).json({ success: false, msg: result.error.issues[0].message });
    }

    const { status, priority, category, assignee, q, page, limit } = result.data;

    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (assignee === 'unassigned') filter.assignedAgent = null;
    else if (assignee === 'me') filter.assignedAgent = req.user._id;
    else if (assignee) filter.assignedAgent = assignee;
    if (q) filter.$text = { $search: q };

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .select('-history -comments')
        .populate('customer', 'name email')
        .populate('assignedAgent', 'name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Ticket.countDocuments(filter),
    ]);

    res.status(200).json({ success: true, tickets, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    console.log('Error in getAllTickets ==> ', err);
    res.status(500).json({ success: false, msg: 'Internal Server Error' });
  }
};

// GET /api/agent/tickets/:id  (history + comments ke saath)
export const getTicketById = async (req, res) => {
  try {
    const result = idParamSchema.safeParse(req.params);
    if (!result.success) {
      return res.status(400).json({ success: false, msg: 'Invalid ticket id' });
    }

    const ticket = await Ticket.findById(result.data.id)
      .populate('customer', 'name email')
      .populate('assignedAgent', 'name email')
      .populate('comments.author', 'name role')
      .populate('history.by', 'name');

    if (!ticket) {
      return res.status(404).json({ success: false, msg: 'Ticket not found' });
    }

    res.status(200).json({ success: true, ticket });
  } catch (err) {
    console.log('Error in agent getTicketById ==> ', err);
    res.status(500).json({ success: false, msg: 'Internal Server Error' });
  }
};

// POST /api/agent/tickets  (agent kisi customer ke naam par ticket banaye)
export const createTicketForCustomer = async (req, res) => {
  try {
    const result = createTicketSchema.safeParse(req.body ?? {});
    if (!result.success) {
      return res.status(400).json({ success: false, msg: result.error.issues[0].message });
    }

    const { customerId, ...data } = result.data;

    if (!customerId) {
      return res.status(400).json({ success: false, msg: 'customerId is required' });
    }

    const customerExists = await User.exists({ _id: customerId, role: 'customer' });
    if (!customerExists) {
      return res.status(400).json({ success: false, msg: 'Invalid customer' });
    }

    const ticket = await Ticket.create({ ...data, customer: customerId });
    res.status(201).json({ success: true, ticket });
  } catch (err) {
    console.log('Error in createTicketForCustomer ==> ', err);
    res.status(500).json({ success: false, msg: 'Internal Server Error' });
  }
};

// PATCH /api/agent/tickets/:id  (status / priority / category / assignedAgent)
// Har badlav history mein jata hai. Assign hote hi open ticket in_progress ho jata hai.
export const updateTicket = async (req, res) => {
  try {
    const idResult = idParamSchema.safeParse(req.params);
    if (!idResult.success) {
      return res.status(400).json({ success: false, msg: 'Invalid ticket id' });
    }

    const bodyResult = updateTicketSchema.safeParse(req.body ?? {});
    if (!bodyResult.success) {
      return res.status(400).json({ success: false, msg: bodyResult.error.issues[0].message });
    }

    const ticket = await Ticket.findById(idResult.data.id).populate('assignedAgent', 'name email');
    if (!ticket) {
      return res.status(404).json({ success: false, msg: 'Ticket not found' });
    }

    const changes = bodyResult.data;

    // 1. Assignee check: sach mein agent hai? (customer ko assign na ho paye)
    let newAgent = null;
    let agentChanged = false;

    if ('assignedAgent' in changes) {
      if (changes.assignedAgent) {
        newAgent = await User.findOne({ _id: changes.assignedAgent, role: 'agent' });
        if (!newAgent) {
          return res.status(400).json({ success: false, msg: 'Assignee must be a valid agent' });
        }
      }
      const oldId = ticket.assignedAgent ? String(ticket.assignedAgent._id) : null;
      const newId = newAgent ? String(newAgent._id) : null;
      agentChanged = oldId !== newId;
    }

    // 2. Assign hua aur ticket open hai, to apne aap in_progress
    if (agentChanged && newAgent && ticket.status === 'open' && !changes.status) {
      changes.status = 'in_progress';
    }

    // 3. Badlav apply karo + history likho
    const addHistory = (field, from, to) =>
      ticket.history.push({ by: req.user._id, field, from: String(from), to: String(to) });

    for (const field of ['status', 'priority', 'category']) {
      if (changes[field] && changes[field] !== ticket[field]) {
        addHistory(field, ticket[field], changes[field]);
        ticket[field] = changes[field];
      }
    }

    if (agentChanged) {
      addHistory('assignedAgent', ticket.assignedAgent?.name || 'none', newAgent?.name || 'none');
      ticket.assignedAgent = newAgent ? newAgent._id : null;
    }

    if (!ticket.isModified()) {
      return res.status(200).json({ success: true, msg: 'Nothing changed', ticket });
    }

    await ticket.save(); // ticket + history ek hi document, ek hi atomic save

    // 4. Naye agent ko notification
    if (agentChanged && newAgent) {
      console.warn('Agent email notification is not configured; ticket assignment was saved without sending email.');
    }

    await ticket.populate('assignedAgent', 'name email');
    res.status(200).json({ success: true, ticket });
  } catch (err) {
    console.log('Error in updateTicket ==> ', err);
    res.status(500).json({ success: false, msg: 'Internal Server Error' });
  }
};

// POST /api/agent/tickets/:id/comments
export const addComment = async (req, res) => {
  try {
    const idResult = idParamSchema.safeParse(req.params);
    if (!idResult.success) {
      return res.status(400).json({ success: false, msg: 'Invalid ticket id' });
    }

    const bodyResult = commentBodySchema.safeParse(req.body ?? {});
    if (!bodyResult.success) {
      return res.status(400).json({ success: false, msg: bodyResult.error.issues[0].message });
    }

    const updated = await Ticket.updateOne(
      { _id: idResult.data.id },
      { $push: { comments: { author: req.user._id, body: bodyResult.data.body } } }
    );

    if (!updated.matchedCount) {
      return res.status(404).json({ success: false, msg: 'Ticket not found' });
    }

    res.status(201).json({ success: true, msg: 'Comment added' });
  } catch (err) {
    console.log('Error in agent addComment ==> ', err);
    res.status(500).json({ success: false, msg: 'Internal Server Error' });
  }
};
