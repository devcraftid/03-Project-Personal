import {
  changePasswordSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
  updateProfileSchema,
} from '@mylife/shared';
import { and, eq } from 'drizzle-orm';
import { Router } from 'express';
import { env } from '../config/env.js';
import { getDb } from '../db/index.js';
import { sessions, users } from '../db/schema.js';
import { type AuthenticatedRequest, authRateLimiter, requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { generateRandomToken, hashPassword, sha256, signAccessToken, verifyPassword } from '../utils/crypto.js';

export const authRouter = Router();

function sanitizeUser(user: typeof users.$inferSelect) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    timezone: user.timezone,
    currency: user.currency,
    theme: user.theme,
    settings: user.settings,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function createSessionTokens(user: typeof users.$inferSelect, userAgent = '') {
  const db = getDb();
  const accessToken = signAccessToken(user.id, user.email);
  const refreshToken = generateRandomToken(40);
  const tokenHash = sha256(refreshToken);
  const expiresAt = new Date(Date.now() + env.jwtRefreshExpiresDays * 86400 * 1000).toISOString();

  await db.insert(sessions).values({
    userId: user.id,
    tokenHash,
    userAgent: userAgent.slice(0, 255),
    expiresAt,
  });

  return { accessToken, refreshToken, expiresAt };
}

authRouter.post('/register', authRateLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const { name, email, password, timezone, currency } = req.body;

    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      res.status(409).json({ error: 'Conflict', message: 'An account with this email already exists' });
      return;
    }

    const passwordHash = hashPassword(password);
    const [created] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash,
        timezone,
        currency,
        theme: 'system',
        settings: {
          notificationsEnabled: true,
          defaultReminderMinutes: 15,
          weekStartsOn: 1,
          compactMode: false,
          autoSyncIntervalSec: 30,
          conflictStrategy: 'ask',
        },
      })
      .returning();

    const tokens = await createSessionTokens(created, req.get('user-agent') || '');
    res.status(201).json({
      user: sanitizeUser(created),
      ...tokens,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', authRateLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const { email, password } = req.body;

    const found = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const user = found[0];
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Unauthorized', message: 'Invalid email or password' });
      return;
    }

    const tokens = await createSessionTokens(user, req.get('user-agent') || '');
    res.json({
      user: sanitizeUser(user),
      ...tokens,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', authRateLimiter, validateBody(refreshSchema), async (req, res, next) => {
  try {
    const db = getDb();
    const { refreshToken } = req.body;
    const tokenHash = sha256(refreshToken);

    const foundSessions = await db.select().from(sessions).where(eq(sessions.tokenHash, tokenHash)).limit(1);
    const session = foundSessions[0];
    if (!session || new Date(session.expiresAt).getTime() <= Date.now()) {
      if (session) {
        await db.delete(sessions).where(eq(sessions.id, session.id));
      }
      res.status(401).json({ error: 'Unauthorized', message: 'Refresh token expired or invalid' });
      return;
    }

    const foundUsers = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
    const user = foundUsers[0];
    if (!user) {
      res.status(401).json({ error: 'Unauthorized', message: 'User not found' });
      return;
    }

    // Rotate refresh token
    await db.delete(sessions).where(eq(sessions.id, session.id));
    const tokens = await createSessionTokens(user, req.get('user-agent') || '');

    res.json({
      user: sanitizeUser(user),
      ...tokens,
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const refreshToken = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : '';
    if (refreshToken) {
      await db
        .delete(sessions)
        .where(and(eq(sessions.userId, req.userId!), eq(sessions.tokenHash, sha256(refreshToken))));
    } else {
      await db.delete(sessions).where(eq(sessions.userId, req.userId!));
    }
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const found = await db.select().from(users).where(eq(users.id, req.userId!)).limit(1);
    if (!found[0]) {
      res.status(404).json({ error: 'NotFound', message: 'User not found' });
      return;
    }
    res.json({ user: sanitizeUser(found[0]) });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/me', requireAuth, validateBody(updateProfileSchema), async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const existingRows = await db.select().from(users).where(eq(users.id, req.userId!)).limit(1);
    const existing = existingRows[0];
    if (!existing) {
      res.status(404).json({ error: 'NotFound', message: 'User not found' });
      return;
    }

    const body = req.body;
    const mergedSettings = body.settings ? { ...existing.settings, ...body.settings } : existing.settings;

    const [updated] = await db
      .update(users)
      .set({
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.timezone !== undefined ? { timezone: body.timezone } : {}),
        ...(body.currency !== undefined ? { currency: body.currency } : {}),
        ...(body.theme !== undefined ? { theme: body.theme } : {}),
        ...(body.avatarUrl !== undefined ? { avatarUrl: body.avatarUrl } : {}),
        settings: mergedSettings,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(users.id, req.userId!))
      .returning();

    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

authRouter.post(
  '/change-password',
  requireAuth,
  validateBody(changePasswordSchema),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const db = getDb();
      const { currentPassword, newPassword } = req.body;
      const found = await db.select().from(users).where(eq(users.id, req.userId!)).limit(1);
      const user = found[0];
      if (!user || !verifyPassword(currentPassword, user.passwordHash)) {
        res.status(400).json({ error: 'InvalidPassword', message: 'Current password is incorrect' });
        return;
      }

      await db
        .update(users)
        .set({ passwordHash: hashPassword(newPassword), updatedAt: new Date().toISOString() })
        .where(eq(users.id, req.userId!));

      // Revoke old sessions
      await db.delete(sessions).where(eq(sessions.userId, req.userId!));

      const tokens = await createSessionTokens(user, req.get('user-agent') || '');
      res.json({ success: true, ...tokens });
    } catch (err) {
      next(err);
    }
  },
);
