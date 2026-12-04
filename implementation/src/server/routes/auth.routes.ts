import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/connection.js';
import { User, Address } from '../db/types.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../auth/jwt.js';
import { authenticate, AuthenticatedRequest } from '../auth/middleware.js';

export const authRouter = Router();

function isValidHttpOrImageDataUrl(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);base64,/i.test(trimmed)) return true;
  return false;
}

function sanitizeUser(user: User) {
  const safe = { ...user };
  delete (safe as any).passwordHash;
  return safe;
}

function issueTokens(user: User) {
  const tokenPayload = {
    userId: user._id,
    email: user.email,
    role: user.role,
    name: user.name,
  };
  return {
    accessToken: signAccessToken(tokenPayload),
    refreshToken: signRefreshToken(tokenPayload),
  };
}

authRouter.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name, phone } = req.body;
    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      typeof name !== 'string' ||
      !email.trim() ||
      !password ||
      !name.trim()
    ) {
      res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
      return;
    }

    if (password.length < 5) {
      res.status(400).json({ success: false, message: 'Password must be at least 5 characters long.' });
      return;
    }

    const normalizedEmail = email.toLowerCase().trim();
    const userCol = db.collection<User>('users');
    const existing = userCol.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(400).json({ success: false, message: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const newUser: User = {
      _id: 'user_' + Math.random().toString(36).substring(2, 10),
      email: normalizedEmail,
      passwordHash,
      name: name.trim(),
      role: 'CUSTOMER',
      permissions: ['read:profile', 'write:orders'],
      phone: typeof phone === 'string' ? phone.trim() : '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    userCol.insertOne(newUser);
    const tokens = issueTokens(newUser);

    res.status(201).json({
      success: true,
      user: sanitizeUser(newUser),
      ...tokens,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Registration failed.' });
  }
});

authRouter.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      res.status(400).json({ success: false, message: 'Email and password are required.' });
      return;
    }

    const userCol = db.collection<User>('users');
    const user = userCol.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      res.status(401).json({ success: false, message: 'Invalid email or password.' });
      return;
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      res.status(401).json({ success: false, message: 'Invalid email or password.' });
      return;
    }

    const tokens = issueTokens(user);

    res.json({
      success: true,
      user: sanitizeUser(user),
      ...tokens,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Login failed.' });
  }
});

authRouter.post('/refresh', async (req: Request, res: Response): Promise<void> => {
  const { refreshToken } = req.body;
  if (typeof refreshToken !== 'string' || !refreshToken) {
    res.status(400).json({ success: false, message: 'Refresh token required.' });
    return;
  }

  const payload = verifyRefreshToken(refreshToken);
  if (!payload) {
    res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
    return;
  }

  const userCol = db.collection<User>('users');
  const user = userCol.findById(payload.userId);
  if (!user) {
    res.status(401).json({ success: false, message: 'User account not found.' });
    return;
  }

  const tokenPayload = {
    userId: user._id,
    email: user.email,
    role: user.role,
    name: user.name,
  };

  const newAccessToken = signAccessToken(tokenPayload);
  res.json({
    success: true,
    accessToken: newAccessToken,
  });
});

authRouter.get('/me', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const userCol = db.collection<User>('users');
  const user = userCol.findById(req.user!.userId);

  if (!user) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }

  res.json({ success: true, user: sanitizeUser(user) });
});

// PATCH /api/auth/profile - Update current user's profile, addresses, and optionally email
authRouter.patch('/profile', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userCol = db.collection<User>('users');
    const user = userCol.findById(req.user!.userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    const { name, email, phone, avatar, addresses, currentPassword } = req.body;
    const updates: Partial<User> = {
      updatedAt: new Date().toISOString(),
    };

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        res.status(400).json({ success: false, message: 'Valid full name is required.' });
        return;
      }
      updates.name = name.trim();
    }

    if (phone !== undefined) {
      if (typeof phone !== 'string') {
        res.status(400).json({ success: false, message: 'Invalid phone format.' });
        return;
      }
      updates.phone = phone.trim();
    }

    if (avatar !== undefined) {
      if (typeof avatar !== 'string' || !isValidHttpOrImageDataUrl(avatar)) {
        res.status(400).json({ success: false, message: 'Avatar must be a valid http/https URL or image file.' });
        return;
      }
      updates.avatar = avatar.trim();
    }

    if (addresses !== undefined) {
      if (!Array.isArray(addresses)) {
        res.status(400).json({ success: false, message: 'Addresses must be a valid list.' });
        return;
      }
      updates.addresses = addresses.map((addr: any, idx: number): Address => ({
        _id: typeof addr._id === 'string' && addr._id ? addr._id : `addr_${Date.now()}_${idx}`,
        firstName: typeof addr.firstName === 'string' ? addr.firstName.trim() : '',
        lastName: typeof addr.lastName === 'string' ? addr.lastName.trim() : '',
        street: typeof addr.street === 'string' ? addr.street.trim() : '',
        apartment: typeof addr.apartment === 'string' ? addr.apartment.trim() : '',
        city: typeof addr.city === 'string' ? addr.city.trim() : '',
        state: typeof addr.state === 'string' ? addr.state.trim() : '',
        postalCode: typeof addr.postalCode === 'string' ? addr.postalCode.trim() : '',
        country: typeof addr.country === 'string' ? addr.country.trim() : 'United States',
        phone: typeof addr.phone === 'string' ? addr.phone.trim() : '',
        isDefault: Boolean(addr.isDefault ?? idx === 0),
      }));
    }

    if (email !== undefined) {
      if (typeof email !== 'string' || !email.trim() || !email.includes('@')) {
        res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
        return;
      }
      const nextEmail = email.toLowerCase().trim();
      if (nextEmail !== user.email.toLowerCase()) {
        if (typeof currentPassword !== 'string' || !currentPassword) {
          res.status(400).json({ success: false, message: 'Current password is required to change your email address.' });
          return;
        }
        const passValid = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!passValid) {
          res.status(401).json({ success: false, message: 'Current password is incorrect.' });
          return;
        }
        const conflict = userCol.findOne({ email: nextEmail });
        if (conflict && conflict._id !== user._id) {
          res.status(400).json({ success: false, message: 'Another account is already using this email address.' });
          return;
        }
        updates.email = nextEmail;
      }
    }

    userCol.updateOne({ _id: user._id }, { $set: updates });
    const updatedUser = userCol.findById(user._id)!;
    const tokens = issueTokens(updatedUser);

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: sanitizeUser(updatedUser),
      ...tokens,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to update profile.' });
  }
});

// PATCH /api/auth/password - Change password (and optionally email) with current password verification
authRouter.patch('/password', authenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userCol = db.collection<User>('users');
    const user = userCol.findById(req.user!.userId);
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    const { currentPassword, newPassword, newEmail } = req.body;
    if (typeof currentPassword !== 'string' || !currentPassword) {
      res.status(400).json({ success: false, message: 'Current password is required.' });
      return;
    }

    const match = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!match) {
      res.status(401).json({ success: false, message: 'Current password is incorrect.' });
      return;
    }

    const updates: Partial<User> = {
      updatedAt: new Date().toISOString(),
    };

    if (newPassword !== undefined && newPassword !== '') {
      if (typeof newPassword !== 'string' || newPassword.length < 5) {
        res.status(400).json({ success: false, message: 'New password must be at least 5 characters long.' });
        return;
      }
      updates.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    if (newEmail !== undefined && newEmail !== '') {
      if (typeof newEmail !== 'string' || !newEmail.trim() || !newEmail.includes('@')) {
        res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
        return;
      }
      const nextEmail = newEmail.toLowerCase().trim();
      if (nextEmail !== user.email.toLowerCase()) {
        const conflict = userCol.findOne({ email: nextEmail });
        if (conflict && conflict._id !== user._id) {
          res.status(400).json({ success: false, message: 'Another account is already using this email address.' });
          return;
        }
        updates.email = nextEmail;
      }
    }

    if (!updates.passwordHash && !updates.email) {
      res.status(400).json({ success: false, message: 'Please provide a new password or new email address to update.' });
      return;
    }

    userCol.updateOne({ _id: user._id }, { $set: updates });
    const updatedUser = userCol.findById(user._id)!;
    const tokens = issueTokens(updatedUser);

    res.json({
      success: true,
      message: 'Account credentials updated successfully.',
      user: sanitizeUser(updatedUser),
      ...tokens,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to update credentials.' });
  }
});
