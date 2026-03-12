import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import { connectDatabase } from './db/index.js';
import { errorHandler } from './middleware/errorHandler.js';

// Routes
import authRoutes from './routes/auth.js';
import uploadRoutes from './routes/upload.js';
import paymentRoutes from './routes/payment.js';
import analyzeRoutes from './routes/analyze.js';
import resultRoutes from './routes/result.js';
import historyRoutes from './routes/history.js';

const app = express();

// Middleware
app.use(cors({
    origin: config.frontend.url,
    credentials: true,
}));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/analyze', analyzeRoutes);
app.use('/api/result', resultRoutes);
app.use('/api/history', historyRoutes);

// Error handling
app.use(errorHandler);

// Initialize database and start server
async function start() {
    try {
        await connectDatabase();

        app.listen(config.port, () => {
            console.log(`
╔════════════════════════════════════════════════════╗
║   Document Simplifier Backend                      ║
║   Running on http://localhost:${config.port}                 ║
║   Environment: ${config.nodeEnv.padEnd(35)}║
║   Database: MongoDB                                ║
╚════════════════════════════════════════════════════╝
      `);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

start();

export default app;
