// =============================================================================
// AUTH ROUTES
// =============================================================================
//
// These routes handle user registration and login.
// 
// Design notes (mid-level):
// - Routes should stay thin. Validation + calling service + returning response.
// - Business logic (password hashing, JWT creation) lives in the service.
// - We use Zod for both runtime validation and great TypeScript inference.
// - Never return the password hash to the client.
//
// In a real system you would also implement:
// - Refresh tokens
// - Password reset flow
// - Email verification
// - Rate limiting on login
// =============================================================================

import { Router } from 'express';
import { z } from 'zod';
import * as authService from '../services/authService';

const router = Router();

// Zod schema for registration
const registerSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().trim().min(2, "Name is required"),
  organizationId: z.string().trim().min(1, "Organization is required"),
}).strict();

// Zod schema for login
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const data = registerSchema.parse(req.body);
    const result = await authService.register(data);

    // Never send password hash back
    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
      },
      token: result.token,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: error.errors 
      });
    }
    
    // In production you'd log this properly (not console.error)
    console.error('Registration error:', error);
    res.status(400).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const data = loginSchema.parse(req.body);
    const result = await authService.login(data);

    res.json({
      message: 'Login successful',
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name,
      },
      token: result.token,
    });
  } catch (error) {
    res.status(401).json({ error: 'Invalid email or password' });
  }
});

export default router;
