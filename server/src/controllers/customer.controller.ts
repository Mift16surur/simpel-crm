import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { generateCustomerCode, normalizeWhatsAppNumber } from '../utils/helpers';

const customerInclude = {
  _count: {
    select: { leads: true },
  },
  createdBy: {
    select: {
      id: true,
      name: true,
      avatarColor: true,
    },
  },
  updatedBy: {
    select: {
      id: true,
      name: true,
      avatarColor: true,
    },
  },
  leads: {
    orderBy: { createdAt: 'desc' as const },
    take: 5,
    select: {
      id: true,
      productInterest: true,
      status: true,
      estimatedValue: true,
      nextFollowUpDate: true,
      createdAt: true,
    },
  },
} satisfies Prisma.CustomerInclude;

export async function getMasterCustomerAnalytics(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0,
      0
    );

    const day = now.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    const startOfWeek = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - diffToMonday,
      0,
      0,
      0,
      0
    );

    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
      0,
      0,
      0,
      0
    );

    const [totalCustomers, todayNewCount, weekNewCount, monthNewCount, activeLeadsCount] =
      await Promise.all([
        prisma.customer.count(),
        prisma.customer.count({ where: { createdAt: { gte: startOfToday } } }),
        prisma.customer.count({ where: { createdAt: { gte: startOfWeek } } }),
        prisma.customer.count({ where: { createdAt: { gte: startOfMonth } } }),
        prisma.lead.count({
          where: { status: { notIn: ['CLOSED_WON', 'CLOSED_LOST'] } },
        }),
      ]);

    res.json({
      totalCustomers,
      todayNewCount,
      weekNewCount,
      monthNewCount,
      activeLeadsCount,
    });
  } catch (error) {
    console.error('Get master customer analytics error:', error);
    res.status(500).json({ message: 'Gagal memuat statistik master pelanggan.' });
  }
}

export async function listCustomers(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const { search, period } = req.query as Record<string, string | undefined>;
    const andConditions: Prisma.CustomerWhereInput[] = [];

    if (search && search.trim()) {
      const q = search.trim();
      andConditions.push({
        OR: [
          { name: { contains: q } },
          { customerCode: { contains: q } },
          { phone: { contains: q } },
          { company: { contains: q } },
          { city: { contains: q } },
        ],
      });
    }

    if (period === 'TODAY') {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      andConditions.push({ createdAt: { gte: start } });
    } else if (period === 'WEEK') {
      const now = new Date();
      const day = now.getDay();
      const diffToMonday = day === 0 ? 6 : day - 1;
      const startOfWeek = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - diffToMonday,
        0,
        0,
        0,
        0
      );
      andConditions.push({ createdAt: { gte: startOfWeek } });
    } else if (period === 'MONTH') {
      const now = new Date();
      const startOfMonth = new Date(
        now.getFullYear(),
        now.getMonth(),
        1,
        0,
        0,
        0,
        0
      );
      andConditions.push({ createdAt: { gte: startOfMonth } });
    }

    const customers = await prisma.customer.findMany({
      where: andConditions.length > 0 ? { AND: andConditions } : undefined,
      include: customerInclude,
      orderBy: { createdAt: 'desc' },
    });

    res.json({ data: customers });
  } catch (error) {
    console.error('List customers error:', error);
    res.status(500).json({ message: 'Gagal memuat daftar master pelanggan.' });
  }
}

export async function createCustomer(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const { name, phone, company, city, notes } = req.body;

    if (!name || !String(name).trim()) {
      res.status(400).json({ message: 'Nama pelanggan wajib diisi.' });
      return;
    }
    if (!phone || !String(phone).trim()) {
      res.status(400).json({ message: 'Nomor WhatsApp wajib diisi.' });
      return;
    }

    const normalizedPhone = normalizeWhatsAppNumber(String(phone));
    if (normalizedPhone.length < 9) {
      res.status(400).json({ message: 'Format nomor WhatsApp tidak valid.' });
      return;
    }

    const existing = await prisma.customer.findUnique({
      where: { phone: normalizedPhone },
      select: { customerCode: true, name: true },
    });
    if (existing) {
      res.status(409).json({
        message: `Nomor WhatsApp ini sudah terdaftar di Master Pelanggan atas nama ${existing.name} (${existing.customerCode}).`,
      });
      return;
    }

    const customerCode = await generateCustomerCode();

    const customer = await prisma.customer.create({
      data: {
        customerCode,
        name: String(name).trim(),
        phone: normalizedPhone,
        company: company ? String(company).trim() : null,
        city: city ? String(city).trim() : null,
        notes: notes ? String(notes).trim() : null,
        createdById: req.user?.id || null,
      },
      include: customerInclude,
    });

    res.status(201).json({ data: customer });
  } catch (error) {
    console.error('Create customer error:', error);
    res.status(500).json({ message: 'Gagal menyimpan pelanggan baru.' });
  }
}

export async function updateCustomer(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const id = String(req.params.id);
    const { name, phone, company, city, notes } = req.body;

    const existing = await prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ message: 'Master pelanggan tidak ditemukan.' });
      return;
    }

    const updateData: Prisma.CustomerUpdateInput = {};
    const leadSyncData: Prisma.LeadUpdateManyMutationInput = {};

    if (name !== undefined && String(name).trim()) {
      updateData.name = String(name).trim();
      leadSyncData.name = String(name).trim();
    }
    if (phone !== undefined) {
      const normalized = normalizeWhatsAppNumber(String(phone));
      if (normalized.length < 9) {
        res.status(400).json({ message: 'Format nomor WhatsApp tidak valid.' });
        return;
      }
      if (normalized !== existing.phone) {
        const dup = await prisma.customer.findUnique({
          where: { phone: normalized },
          select: { name: true, customerCode: true },
        });
        if (dup) {
          res.status(409).json({
            message: `Nomor WhatsApp sudah digunakan oleh ${dup.name} (${dup.customerCode}).`,
          });
          return;
        }
      }
      updateData.phone = normalized;
      leadSyncData.phone = normalized;
    }
    if (company !== undefined) {
      const val = company ? String(company).trim() : null;
      updateData.company = val;
      leadSyncData.company = val;
    }
    if (city !== undefined) {
      const val = city ? String(city).trim() : null;
      updateData.city = val;
      leadSyncData.city = val;
    }
    if (notes !== undefined) {
      updateData.notes = notes ? String(notes).trim() : null;
    }
    if (req.user?.id) {
      updateData.updatedBy = { connect: { id: req.user.id } };
    }

    const updated = await prisma.customer.update({
      where: { id },
      data: updateData,
      include: customerInclude,
    });

    // Sinkronkan identitas profil ke seluruh prospek/lead milik pelanggan ini
    if (Object.keys(leadSyncData).length > 0) {
      await prisma.lead.updateMany({
        where: { customerId: id },
        data: leadSyncData,
      });
    }

    res.json({ data: updated });
  } catch (error) {
    console.error('Update customer error:', error);
    res.status(500).json({ message: 'Gagal memperbarui profil pelanggan.' });
  }
}

export async function deleteCustomer(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const id = String(req.params.id);
    const existing = await prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ message: 'Master pelanggan tidak ditemukan.' });
      return;
    }
    await prisma.customer.delete({ where: { id } });
    res.json({ message: 'Master pelanggan berhasil dihapus.' });
  } catch (error) {
    console.error('Delete customer error:', error);
    res.status(500).json({ message: 'Gagal menghapus master pelanggan.' });
  }
}
