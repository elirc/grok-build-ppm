// =============================================================================
// BACKEND ENTRY POINT - grokbuildppmproject
// =============================================================================
//
// This is the main entry point for the Node.js / TypeScript / Express backend.
//
// EDUCATIONAL NOTES (Mid/Senior Level Focus):
// - We keep this file very small and clean. All business logic lives elsewhere.
// - This follows the "thin entry point" pattern used in real production apps.
// - Environment config, middleware, and route mounting are the only responsibilities here.
// - In larger systems you would also see: structured logging, tracing, health checks,
//   graceful shutdown, and dependency injection setup.
//
// Tech Choices & Why:
// - Express: Simple, widely understood, good for learning architecture without magic.
// - TypeScript: Catches errors early and documents intent (essential at mid-level).
// - Prisma: Type-safe database access (huge productivity win over raw SQL or older ORMs).
// - Zod: Runtime validation that also gives great TypeScript types.
//
// Architecture Overview:
// Routes → Controllers (thin) → Services (business logic) → Repositories (data access)
// This layering makes testing, maintenance, and scaling much easier.
//
// All important files contain extensive comments explaining:
// - What the code does
// - Why it was written this way
// - How it interacts with other parts of the system
// - Common junior mistakes and how to avoid them
// =============================================================================

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Import route modules (we will create these with heavy comments)
import portfolioRoutes from './routes/portfolioRoutes';
import projectRoutes from './routes/projectRoutes';
import taskRoutes from './routes/taskRoutes';
import authRoutes from './routes/authRoutes';

// Load environment variables early
dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// -----------------------------------------------------------------------------
// MIDDLEWARE
// -----------------------------------------------------------------------------

// CORS - Allow frontend (React on Vite default port) to talk to backend
// In production you would restrict this to your actual frontend domain.
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));

// Parse JSON bodies
// This middleware makes req.body available as a parsed object.
app.use(express.json());

// -----------------------------------------------------------------------------
// ROUTES
// -----------------------------------------------------------------------------
// We mount routes under /api to keep things organized.
// Each domain (portfolios, projects, tasks) has its own router file.
// This is better than dumping everything in one giant file.

app.use('/api/auth', authRoutes);
app.use('/api/portfolios', portfolioRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);

// Health check endpoint - useful for Docker, load balancers, and monitoring
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// -----------------------------------------------------------------------------
// ERROR HANDLING (Basic global handler)
// -----------------------------------------------------------------------------
// In a real mid-level system you would have custom error classes,
// structured logging, and different behavior per environment.
// This is a starting point with comments.
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  
  const status = err.status || 500;
  res.status(status).json({
    error: {
      message: process.env.NODE_ENV === 'development' ? err.message : 'Internal Server Error',
      // In production we would not leak stack traces
    }
  });
});

// -----------------------------------------------------------------------------
// START SERVER
// -----------------------------------------------------------------------------
app.listen(PORT, () => {
  console.log(`🚀 PPM Backend running on http://localhost:${PORT}`);
  console.log(`📘 See JOURNAL.md and PHASE_PLANS.md for learning context`);
});
