import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../utils/prisma';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { normalizeWhatsAppNumber } from '../utils/helpers';

const JWT_SECRET = process.env.JWT_SECRET || 'simpel-crm-super-secret-jwt-key-2026';

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body as { email?: string; password?: string };

    if (!email || !password) {
      res.status(400).json({ message: 'Email dan kata sandi wajib diisi.' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (!user || !user.isActive) {
      res.status(401).json({ message: 'Email atau kata sandi salah.' });
      return;
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      res.status(401).json({ message: 'Email atau kata sandi salah.' });
      return;
    }

    const payload = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as 'ADMIN' | 'PIC_CS',
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatarColor: user.avatarColor,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server saat login.' });
  }
}

export async function getMe(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Tidak terautentikasi.' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        avatarColor: true,
      },
    });

    if (!user) {
      res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
      return;
    }

    res.json({ user });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({ message: 'Gagal memuat profil pengguna.' });
  }
}

export async function updateMyProfile(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Tidak terautentikasi.' });
      return;
    }

    const { name, phone, avatarColor } = req.body as {
      name?: string;
      phone?: string | null;
      avatarColor?: string;
    };

    if (!name || !name.trim()) {
      res.status(400).json({ message: 'Nama lengkap wajib diisi.' });
      return;
    }

    const normalizedPhone = phone && phone.trim()
      ? normalizeWhatsAppNumber(phone.trim())
      : null;

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name: name.trim(),
        phone: normalizedPhone,
        ...(avatarColor ? { avatarColor } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        avatarColor: true,
      },
    });

    res.json({ user: updated, message: 'Profil berhasil diperbarui.' });
  } catch (error) {
    console.error('UpdateMyProfile error:', error);
    res.status(500).json({ message: 'Gagal memperbarui profil pengguna.' });
  }
}

export async function changePassword(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Tidak terautentikasi.' });
      return;
    }

    const { currentPassword, newPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
    };

    if (!currentPassword || !newPassword) {
      res
        .status(400)
        .json({ message: 'Kata sandi lama dan kata sandi baru wajib diisi.' });
      return;
    }

    if (newPassword.length < 6) {
      res
        .status(400)
        .json({ message: 'Kata sandi baru minimal 6 karakter.' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
      return;
    }

    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      res.status(400).json({ message: 'Kata sandi lama tidak sesuai.' });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    res.json({ message: 'Kata sandi berhasil diperbarui.' });
  } catch (error) {
    console.error('ChangePassword error:', error);
    res.status(500).json({ message: 'Gagal mengubah kata sandi.' });
  }
}
