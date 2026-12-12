import 'dotenv/config';
import express from "express";
import cors from 'cors';
import cookieParser from "cookie-parser";

// Importing db connection
import { connectToMongoDB } from './src/config/database.js';
import { connectToRedis } from './src/config/redis.js';


// Importing routes

import userRouter from './src/routes/User.route.js';
import agentRouter from './src/routes/Agent.route.js';

const app = express();

// credentials: true + exact origin, tabhi browser cookie bhejega
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.use('/api/user', userRouter);
app.use('/api/agent', agentRouter);

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));


// Global error handler (route se bachi hui galtiyan yahan aati hain)
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ success: false, msg: 'Invalid JSON body' });
  if (err.code === 11000) return res.status(409).json({ success: false, msg: 'Already exists' });
  if (err.name === 'ValidationError') return res.status(400).json({ success: false, msg: err.message });
  if (err.name === 'CastError') return res.status(400).json({ success: false, msg: 'Invalid id' });

  console.error(err);
  res.status(500).json({ success: false, msg: 'Something went wrong' });
});

const startServer = async () => {

    try {
        await connectToMongoDB();
        await connectToRedis();

        app.listen(3000, () => {
            console.log("Server started at 3000");
        })
    }
    catch (err) {
        console.log("Some error in starting server --> ", err.message);
    }

}

await startServer();



