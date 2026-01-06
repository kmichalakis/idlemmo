import { Request, Response } from 'express';
import { PrismaClient } from '@idlemmo/database';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';

export const register = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: { email, password: hashedPassword }
        });

        const token = jwt.sign({ userId: user.id }, JWT_SECRET);
        res.json({ token, user });
    } catch (error) {
        res.status(500).json({ error: 'Registration failed' });
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;
        console.log(`Login attempt for: ${email}`);
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.password) {
            console.log('User not found or no password');
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            console.log('Invalid password');
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign({ userId: user.id }, JWT_SECRET);
        res.json({ token, user });
    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
};

export const guestLogin = async (req: Request, res: Response) => {
    try {
        const user = await prisma.user.create({
            data: { isGuest: true }
        });
        const token = jwt.sign({ userId: user.id }, JWT_SECRET);
        res.json({ token, user });
    } catch (error) {
        res.status(500).json({ error: 'Guest login failed' });
    }
};
