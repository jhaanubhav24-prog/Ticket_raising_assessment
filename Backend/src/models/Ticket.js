import mongoose from 'mongoose';
import { PRIORITIES, STATUSES, CATEGORIES } from '../constants.js';

const { Schema } = mongoose;


// Embedded: kisne, kab, kya badla
const historySchema = new Schema(
  {
    by: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    field: { type: String, required: true },
    from: { type: String },
    to: { type: String },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

// Embedded: ticket ke notes/comments
const commentSchema = new Schema({
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  body: { type: String, required: true, trim: true, maxlength: 2000 },
  at: { type: Date, default: Date.now },
});

const ticketSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },

    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedAgent: { type: Schema.Types.ObjectId, ref: 'User', default: null },

    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    status: { type: String, enum: STATUSES, default: 'open' },
    category: { type: String, enum: CATEGORIES, default: 'general' },

    history: [historySchema],
    comments: [commentSchema],
  },
  { timestamps: true }
);

ticketSchema.index({ customer: 1, createdAt: -1 });
ticketSchema.index({ status: 1 });
ticketSchema.index({ assignedAgent: 1 });
ticketSchema.index({ title: 'text', description: 'text' });

const Ticket = mongoose.model('Ticket', ticketSchema);

export default Ticket;