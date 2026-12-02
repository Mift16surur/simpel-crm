import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { normalizeWhatsAppNumber } from '../utils/helpers';

const VALID_ROLES = ['ADMIN', 'PIC_CS'] as const;

export async function listUsers(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const includeInactive =
      req.query.includeInactive === 'true' && req.user?.role === 'ADMIN';

    const users = await prisma.user.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: [{ role: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        avatarColor: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: { leads: true },
        },
      },
    });

    res.json({ data: users });
  } catch (error) {
    console.error('List users error:', error);
    res.status(500).json({ message: 'Gagal mengambil daftar pengguna.' });
  }
}

export async function createUser(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const { name, email, password, role, phone, avatarColor } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      role?: string;
      phone?: string | null;
      avatarColor?: string;
    };

    if (!name?.trim() || !email?.trim() || !password) {
      res
        .status(400)
        .json({ message: 'Nama, email, dan kata sandi wajib diisi.' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ message: 'Kata sandi minimal 6 karakter.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existing) {
      res.status(409).json({ message: 'Email ini sudah terdaftar.' });
      return;
    }

    const resolvedRole = VALID_ROLES.includes(role as 'ADMIN' | 'PIC_CS')
      ? (role as 'ADMIN' | 'PIC_CS')
      : 'PIC_CS';

    const passwordHash = await bcrypt.hash(password, 10);
    const normalizedPhone =
      phone && phone.trim() ? normalizeWhatsAppNumber(phone.trim()) : null;

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: resolvedRole,
        phone: normalizedPhone,
        avatarColor: avatarColor || (resolvedRole === 'ADMIN' ? '#2563EB' : '#059669'),
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        avatarColor: true,
        isActive: true,
        createdAt: true,
        _count: { select: { leads: true } },
      },
    });

    res.status(201).json({ data: user });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ message: 'Gagal menambahkan pengguna baru.' });
  }
}

export async function updateUser(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const id = String(req.params.id);
    const { name, email, password, role, phone, avatarColor, isActive } =
      req.body as {
        name?: string;
        email?: string;
        password?: string;
        role?: string;
        phone?: string | null;
        avatarColor?: string;
        isActive?: boolean;
      };

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
      return;
    }

    // Proteksi agar Admin tidak menonaktifkan atau menurunkan peran akunnya sendiri
    if (req.user?.id === id) {
      if (isActive === false) {
        res
          .status(400)
          .json({ message: 'Anda tidak dapat menonaktifkan akun sendiri.' });
        return;
      }
      if (role && role !== 'ADMIN') {
        res.status(400).json({
          message: 'Anda tidak dapat menurunkan peran akun Administrator sendiri.',
        });
        return;
      }
    }

    const updateData: Record<string, unknown> = {};

    if (name !== undefined && name.trim()) {
      updateData.name = name.trim();
    }
    if (email !== undefined && email.trim()) {
      const normalizedEmail = email.trim().toLowerCase();
      if (normalizedEmail !== existing.email) {
        const dup = await prisma.user.findUnique({
          where: { email: normalizedEmail },
          select: { id: true },
        });
        if (dup) {
          res.status(409).json({ message: 'Email sudah digunakan pengguna lain.' });
          return;
        }
      }
      updateData.email = normalizedEmail;
    }
    if (role !== undefined && VALID_ROLES.includes(role as 'ADMIN' | 'PIC_CS')) {
      updateData.role = role;
    }
    if (phone !== undefined) {
      updateData.phone =
        phone && phone.trim() ? normalizeWhatsAppNumber(phone.trim()) : null;
    }
    if (avatarColor !== undefined) {
      updateData.avatarColor = avatarColor;
    }
    if (typeof isActive === 'boolean') {
      updateData.isActive = isActive;
    }
    if (password && password.trim()) {
      if (password.length < 6) {
        res.status(400).json({ message: 'Kata sandi baru minimal 6 karakter.' });
        return;
      }
      updateData.passwordHash = await bcrypt.hash(password, 10);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        avatarColor: true,
        isActive: true,
        createdAt: true,
        _count: { select: { leads: true } },
      },
    });

    res.json({ data: updated });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Gagal memperbarui data pengguna.' });
  }
}

export async function deleteUser(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const id = String(req.params.id);

    if (req.user?.id === id) {
      res
        .status(400)
        .json({ message: 'Anda tidak dapat menghapus akun sendiri.' });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
      return;
    }

    await prisma.user.delete({ where: { id } });
    res.json({ message: 'Pengguna berhasil dihapus.' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Gagal menghapus pengguna.' });
  }
}
