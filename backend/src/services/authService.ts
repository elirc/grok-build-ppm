// =============================================================================
// AUTH SERVICE
// =============================================================================
//
// This service handles user registration and authentication logic.
//
// Important architectural points:
//
// 1. **Never put crypto logic in routes** - it belongs in a service so it can be tested
//    and reused (e.g., if you later add password reset).
//
// 2. **Password hashing**: We use bcrypt. In 2026 many teams also consider Argon2,
//    but bcrypt is still very common and sufficient for most applications.
//
// 3. **JWT**: We sign a minimal payload. In real systems you often include
//    roles/permissions in the token (or use a separate claims endpoint).
//
// 4. **Error messages**: We deliberately return generic messages on login failure
//    to avoid leaking whether an email exists (security best practice).
//
// This service will later be extended with:
// - Refresh token logic
// - Permission checking helpers
// - Organization membership validation
// =============================================================================

import { prisma } from '../lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'change-this-in-production';
const JWT_EXPIRES_IN = '7d';

interface RegisterInput {
  email: string;
  password: string;
  name: string;
  organizationId: string;
}

interface LoginInput {
  email: string;
  password: string;
}

export async function register(input: RegisterInput) {
  // Check if user already exists
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existing) {
    throw new Error('User already exists');
  }

  // Hash password with cost factor 10 (good balance for most apps)
  const passwordHash = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      name: input.name,
      organizationId: input.organizationId,
    },
  });

  // Generate JWT
  const token = jwt.sign(
    { 
      userId: user.id, 
      email: user.email 
    }, 
    JWT_SECRET, 
    { expiresIn: JWT_EXPIRES_IN }
  );

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
    token,
  };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user) {
    throw new Error('Invalid credentials');
  }

  const isValid = await bcrypt.compare(input.password, user.passwordHash);

  if (!isValid) {
    throw new Error('Invalid credentials');
  }

  const token = jwt.sign(
    { 
      userId: user.id, 
      email: user.email 
    }, 
    JWT_SECRET, 
    { expiresIn: JWT_EXPIRES_IN }
  );

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
    token,
  };
}
