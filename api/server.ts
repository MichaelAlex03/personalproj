import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { corsOptions } from './config/corsOptions.js';
import { env } from './config/env.js';
import { router as authRouter } from './routes/auth.js';
import { router as apiRouter } from './routes/api.js'

const PORT = process.env.PORT || 3000;

const app = express();

app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());

app.use('/auth', authRouter);




// app.use('/api',)




// Starts node server
app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`)
})