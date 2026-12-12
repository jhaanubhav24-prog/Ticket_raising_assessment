import Ticket from '../models/Ticket.js';
import { createTicketSchema, listQuerySchema, idParamSchema } from '../validators/ticket.validate.js';
import { commentBodySchema } from '../validators/comment.validate.js';

// POST /api/user/tickets
export const createTicket = async (req, res) => {
  try {
    const result = createTicketSchema.safeParse(req.body ?? {});
    if (!result.success) {
      return res.status(400).json({ success: false, msg: result.error.issues[0].message });
    }

    // customerId body se aaye to bhi ignore, ticket hamesha login wale customer ka
    const { title, description, priority, category } = result.data;

    const ticket = await Ticket.create({
      title, description, priority, category,
      customer: req.user._id,
    });

    res.status(201).json({ success: true, ticket });
  } catch (err) {
    console.log('Error in customer createTicket ==> ', err);
    res.status(500).json({ success: false, msg: 'Internal Server Error' });
  }
};

// GET /api/user/tickets?status=&priority=&category=&page=&limit=
export const getMyTickets = async (req, res) => {
  try {
    const result = listQuerySchema.safeParse(req.query);
    if (!result.success) {
      return res.status(400).json({ success: false, msg: result.error.issues[0].message });
    }

    const { status, priority, category, page, limit } = result.data;

    const filter = { customer: req.user._id }; // sirf apne tickets
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;

    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .select('-history -comments')
        .populate('assignedAgent', 'name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Ticket.countDocuments(filter),
    ]);

    res.status(200).json({ success: true, tickets, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    console.log('Error in getMyTickets ==> ', err);
    res.status(500).json({ success: false, msg: 'Internal Server Error' });
  }
};

// GET /api/user/tickets/:id
export const getMyTicketById = async (req, res) => {
  try {
    const result = idParamSchema.safeParse(req.params);
    if (!result.success) {
      return res.status(400).json({ success: false, msg: 'Invalid ticket id' });
    }

    // id ke saath customer bhi match karo. Dusre ka ticket ho to 404
    const ticket = await Ticket.findOne({ _id: result.data.id, customer: req.user._id })
      .populate('assignedAgent', 'name')
      .populate('comments.author', 'name role')
      .populate('history.by', 'name');

    if (!ticket) {
      return res.status(404).json({ success: false, msg: 'Ticket not found' });
    }

    res.status(200).json({ success: true, ticket });
  } catch (err) {
    console.log('Error in getMyTicketById ==> ', err);
    res.status(500).json({ success: false, msg: 'Internal Server Error' });
  }
};

// POST /api/user/tickets/:id/comments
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
      { _id: idResult.data.id, customer: req.user._id }, // sirf apne ticket par
      { $push: { comments: { author: req.user._id, body: bodyResult.data.body } } }
    );

    if (!updated.matchedCount) {
      return res.status(404).json({ success: false, msg: 'Ticket not found' });
    }

    res.status(201).json({ success: true, msg: 'Comment added' });
  } catch (err) {
    console.log('Error in customer addComment ==> ', err);
    res.status(500).json({ success: false, msg: 'Internal Server Error' });
  }
};
