import { Request, Response, Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabase } from '../../config/supabase';
import { normalizePhoneNumber } from '../whatsapp/parser';

export const authRouter = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-boucherie-nouvelle-dev-key-12345';

// Middleware to protect routes and verify JWT
export const verifyToken = (req: any, res: Response, next: () => void) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Middleware to restrict access to STAFF or ADMIN
export const requireStaff = (req: any, res: Response, next: () => void) => {
  if (req.user.role !== 'STAFF' && req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Forbidden: Staff or Admin role required' });
  }
  next();
};

// 1. REGISTER (Email or Phone + Password)
authRouter.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, phone, password, role } = req.body;

    if (!name || !password || (!email && !phone)) {
      return res.status(400).json({ error: 'Name, password, and either email or phone are required.' });
    }

    const normalizedPhone = phone ? normalizePhoneNumber(phone) : '';

    // Check if phone or email already exists in profiles
    if (normalizedPhone) {
      const { data: existingPhone } = await supabase
        .from('profiles')
        .select('id')
        .eq('phone', normalizedPhone)
        .single();
      if (existingPhone) {
        return res.status(400).json({ error: 'Phone number already registered.' });
      }
    }

    if (email) {
      const { data: existingEmail } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', email.toLowerCase())
        .single();
      if (existingEmail) {
        return res.status(400).json({ error: 'Email already registered.' });
      }
    }

    // Encrypt password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user profile
    const { data: newProfile, error } = await supabase
      .from('profiles')
      .insert({
        name,
        email: email ? email.toLowerCase() : null,
        phone: normalizedPhone,
        password_hash: passwordHash,
        role: role || 'CLIENT' // Default to CLIENT, STAFF or ADMIN set in DB
      })
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    // Generate JWT
    const token = jwt.sign(
      { id: newProfile.id, name: newProfile.name, role: newProfile.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      message: 'Registration successful',
      token,
      profile: {
        id: newProfile.id,
        name: newProfile.name,
        phone: newProfile.phone,
        email: newProfile.email,
        role: newProfile.role
      }
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// 2. LOGIN (Email or Phone + Password)
authRouter.post('/login', async (req: Request, res: Response) => {
  try {
    const { identifier, password } = req.body; // 'identifier' can be email or phone

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Email/Phone and password are required.' });
    }

    // Search for profile by email OR phone
    let query = supabase.from('profiles').select('*');
    
    if (identifier.includes('@')) {
      query = query.eq('email', identifier.toLowerCase());
    } else {
      query = query.eq('phone', normalizePhoneNumber(identifier));
    }

    const { data: profile, error } = await query.single();

    if (error || !profile || !profile.password_hash) {
      return res.status(401).json({ error: 'Invalid email, phone, or password.' });
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(password, profile.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email, phone, or password.' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: profile.id, name: profile.name, role: profile.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(200).json({
      message: 'Login successful',
      token,
      profile: {
        id: profile.id,
        name: profile.name,
        phone: profile.phone,
        email: profile.email,
        role: profile.role
      }
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});
