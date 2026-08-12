import prisma from '../config/prisma.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { generateToken } from '../utils/jwt.js';

// Helper to filter out sensitive fields
const sanitizeUser = (user) => {
  const { password_hash, ...safeUser } = user;
  return safeUser;
};

// POST /api/auth/register
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    // 1. Required fields validation
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Name is required' });
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }
    if (!password) {
      return res.status(400).json({ success: false, error: 'Password is required' });
    }
    if (!role) {
      return res.status(400).json({ success: false, error: 'Role is required' });
    }

    // 2. Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({ success: false, error: 'Invalid email address' });
    }

    // 3. Password length validation
    if (password.length < 6) {
      return res
        .status(400)
        .json({ success: false, error: 'Password must be at least 6 characters long' });
    }

    // 4. Role restriction (ADMIN cannot be self-registered)
    const normalizedRole = String(role).toUpperCase();
    if (!['CLIENT', 'FREELANCER'].includes(normalizedRole)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid role. Public registration is allowed only for CLIENT or FREELANCER',
      });
    }

    // 5. Unique email check
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return res
        .status(409)
        .json({ success: false, error: 'An account with this email already exists' });
    }

    // 6. Hash password
    const hashedPassword = await hashPassword(password);

    // 7. Create user + associated profile in a transaction
    const newUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: name.trim(),
          email: normalizedEmail,
          password_hash: hashedPassword,
          role: normalizedRole,
          status: 'ACTIVE',
        },
      });

      if (normalizedRole === 'CLIENT') {
        await tx.clientProfile.create({
          data: { user_id: user.id },
        });
      } else if (normalizedRole === 'FREELANCER') {
        await tx.freelancerProfile.create({
          data: { user_id: user.id },
        });
      }

      return user;
    });

    // 8. Generate JWT Token
    const token = generateToken({
      id: newUser.id,
      email: newUser.email,
      role: newUser.role,
    });

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: sanitizeUser(newUser),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ success: false, error: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        client_profile: true,
        freelancer_profile: true,
      },
    });

    if (!user) {
      return res
        .status(401)
        .json({ success: false, error: 'Invalid email or password' });
    }

    const isMatch = await comparePassword(password, user.password_hash);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, error: 'Invalid email or password' });
    }

    if (user.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        error: 'Your account is inactive or suspended',
      });
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/auth/me
export const getMe = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        client_profile: true,
        freelancer_profile: true,
      },
    });

    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    return res.status(200).json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};
