import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { generateCustomerCode, normalizeWhatsAppNumber } from '../utils/helpers';

const VALID_STATUSES = [
  'NEW_LEAD',
  'CONTACTED',
  'QUALIFIED',
  'PROPOSAL',
  'NEGOTIATION',
  'CLOSED_WON',
  'CLOSED_LOST',
] as const;

const VALID_PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'] as const;

const VALID_SOURCES = [
  'WHATSAPP',
  'INSTAGRAM',
  'TIKTOK',
  'WEBSITE',
  'REFERRAL',
  'OFFLINE',
] as const;

const leadInclude = {
  pic: {
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatarColor: true,
    },
  },
  _count: {
    select: {
      followUpLogs: true,
    },
  },
} satisfies Prisma.LeadInclude;

function buildRoleScope(req: AuthenticatedRequest): Prisma.LeadWhereInput {
  if (req.user?.role === 'PIC_CS') {
    return {
      OR: [{ picId: req.user.id }, { picId: null }],
    };
  }
  return {};
}

export async function getDashboardStats(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const roleScope = buildRoleScope(req);
    const leads = await prisma.lead.findMany({
      where: roleScope,
      include: leadInclude,
      orderBy: [{ nextFollowUpDate: 'asc' }, { createdAt: 'desc' }],
    });

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const activeLeads = leads.filter(
      (l) => l.status !== 'CLOSED_WON' && l.status !== 'CLOSED_LOST'
    );
    const wonLeads = leads.filter((l) => l.status === 'CLOSED_WON');
    const lostLeads = leads.filter((l) => l.status === 'CLOSED_LOST');

    const totalPotentialValue = activeLeads.reduce(
      (sum, l) => sum + (l.estimatedValue || 0),
      0
    );
    const totalWonValue = wonLeads.reduce(
      (sum, l) => sum + (l.estimatedValue || 0),
      0
    );

    const todayFollowUps = activeLeads.filter(
      (l) => l.nextFollowUpDate && new Date(l.nextFollowUpDate) <= endOfToday
    );

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const overdueCount = todayFollowUps.filter(
      (l) => l.nextFollowUpDate && new Date(l.nextFollowUpDate) < startOfToday
    ).length;

    const byStatus = VALID_STATUSES.map((status) => {
      const items = leads.filter((l) => l.status === status);
      return {
        status,
        count: items.length,
        totalValue: items.reduce((sum, l) => sum + (l.estimatedValue || 0), 0),
      };
    });

    const conversionRate =
      leads.length > 0 ? Math.round((wonLeads.length / leads.length) * 100) : 0;

    res.json({
      summary: {
        totalLeads: leads.length,
        activeLeadsCount: activeLeads.length,
        wonCount: wonLeads.length,
        lostCount: lostLeads.length,
        totalPotentialValue,
        totalWonValue,
        todayFollowUpCount: todayFollowUps.length,
        overdueCount,
        conversionRate,
      },
      byStatus,
      todayFollowUps,
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ message: 'Gagal memuat ringkasan dashboard.' });
  }
}

export async function listLeads(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const { status, source, priority, picId, search, due, period } =
      req.query as Record<string, string | undefined>;

    const andConditions: Prisma.LeadWhereInput[] = [buildRoleScope(req)];

    if (status && status !== 'ALL') {
      andConditions.push({ status });
    }
    if (source && source !== 'ALL') {
      andConditions.push({ source });
    }
    if (priority && priority !== 'ALL') {
      andConditions.push({ priority });
    }
    if (picId && picId !== 'ALL') {
      andConditions.push({ picId: picId === 'UNASSIGNED' ? null : picId });
    }
    if (search && search.trim()) {
      const q = search.trim();
      andConditions.push({
        OR: [
          { name: { contains: q } },
          { customerCode: { contains: q } },
          { phone: { contains: q } },
          { company: { contains: q } },
          { city: { contains: q } },
          { productInterest: { contains: q } },
        ],
      });
    }

    if (period === 'TODAY') {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      andConditions.push({ createdAt: { gte: start } });
    } else if (period === 'WEEK') {
      const now = new Date();
      const day = now.getDay(); // 0=Minggu, 1=Senin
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
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      andConditions.push({ createdAt: { gte: startOfMonth } });
    }

    if (due === 'TODAY_OR_OVERDUE') {
      const endOfToday = new Date();
      endOfToday.setHours(23, 59, 59, 999);
      andConditions.push({
        status: { notIn: ['CLOSED_WON', 'CLOSED_LOST'] },
        nextFollowUpDate: { lte: endOfToday },
      });
    } else if (due === 'OVERDUE') {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      andConditions.push({
        status: { notIn: ['CLOSED_WON', 'CLOSED_LOST'] },
        nextFollowUpDate: { lt: startOfToday },
      });
    } else if (due === 'UPCOMING') {
      const endOfToday = new Date();
      endOfToday.setHours(23, 59, 59, 999);
      andConditions.push({
        status: { notIn: ['CLOSED_WON', 'CLOSED_LOST'] },
        nextFollowUpDate: { gt: endOfToday },
      });
    } else if (due === 'UNSCHEDULED') {
      andConditions.push({
        status: { notIn: ['CLOSED_WON', 'CLOSED_LOST'] },
        nextFollowUpDate: null,
      });
    }

    const leads = await prisma.lead.findMany({
      where: { AND: andConditions },
      include: leadInclude,
      orderBy: [{ updatedAt: 'desc' }],
    });

    res.json({ data: leads });
  } catch (error) {
    console.error('List leads error:', error);
    res.status(500).json({ message: 'Gagal memuat daftar lead.' });
  }
}

export async function getLeadById(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const id = String(req.params.id);

    const lead = await prisma.lead.findUnique({
      where: { id },
      include: {
        ...leadInclude,
        followUpLogs: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatarColor: true,
                role: true,
              },
            },
          },
        },
      },
    });

    if (!lead) {
      res.status(404).json({ message: 'Data pelanggan tidak ditemukan.' });
      return;
    }

    if (
      req.user?.role === 'PIC_CS' &&
      lead.picId !== null &&
      lead.picId !== req.user.id
    ) {
      res.status(403).json({ message: 'Anda tidak memiliki akses ke pelanggan ini.' });
      return;
    }

    res.json({ data: lead });
  } catch (error) {
    console.error('Get lead by id error:', error);
    res.status(500).json({ message: 'Gagal memuat detail pelanggan.' });
  }
}

export async function createLead(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const {
      customerId,
      name,
      phone,
      company,
      city,
      source,
      productInterest,
      status,
      priority,
      estimatedValue,
      nextFollowUpDate,
      notes,
      picId,
    } = req.body;

    let customer = customerId
      ? await prisma.customer.findUnique({ where: { id: String(customerId) } })
      : null;

    if (customerId && !customer) {
      res.status(404).json({
        message: 'Pelanggan dari Master Pelanggan tidak ditemukan.',
      });
      return;
    }

    // Fallback jika createLead dipanggil tanpa customerId (backward-compatible)
    if (!customer) {
      if (!name || !String(name).trim() || !phone || !String(phone).trim()) {
        res.status(400).json({
          message: 'Silakan pilih pelanggan dari Master Pelanggan terlebih dahulu.',
        });
        return;
      }
      const normalizedPhone = normalizeWhatsAppNumber(String(phone));
      if (normalizedPhone.length < 9) {
        res.status(400).json({ message: 'Format nomor WhatsApp tidak valid.' });
        return;
      }

      customer = await prisma.customer.findUnique({
        where: { phone: normalizedPhone },
      });
      if (!customer) {
        const customerCode = await generateCustomerCode();
        customer = await prisma.customer.create({
          data: {
            customerCode,
            name: String(name).trim(),
            phone: normalizedPhone,
            company: company ? String(company).trim() : null,
            city: city ? String(city).trim() : null,
          },
        });
      }
    }

    const resolvedPicId =
      req.user?.role === 'PIC_CS' ? req.user.id : picId || req.user?.id || null;

    const lead = await prisma.lead.create({
      data: {
        customerId: customer.id,
        customerCode: customer.customerCode,
        name: customer.name,
        phone: customer.phone,
        company: customer.company,
        city: customer.city,
        source: VALID_SOURCES.includes(source) ? source : 'WHATSAPP',
        productInterest: productInterest ? String(productInterest).trim() : null,
        status: VALID_STATUSES.includes(status) ? status : 'NEW_LEAD',
        priority: VALID_PRIORITIES.includes(priority) ? priority : 'MEDIUM',
        estimatedValue: Number.isFinite(Number(estimatedValue))
          ? Math.max(0, Math.round(Number(estimatedValue)))
          : 0,
        nextFollowUpDate: nextFollowUpDate ? new Date(nextFollowUpDate) : null,
        notes: notes ? String(notes).trim() : null,
        picId: resolvedPicId,
      },
      include: leadInclude,
    });

    if (req.user) {
      await prisma.followUpLog.create({
        data: {
          leadId: lead.id,
          userId: req.user.id,
          channel: 'NOTE',
          note: `Prospek baru dibuat untuk ${customer.name} (${customer.customerCode})${
            lead.productInterest ? ` — ${lead.productInterest}` : ''
          }.`,
          nextFollowUpDate: lead.nextFollowUpDate,
        },
      });
    }

    res.status(201).json({ data: lead });
  } catch (error) {
    console.error('Create lead error:', error);
    res.status(500).json({ message: 'Gagal menyimpan prospek baru.' });
  }
}

export async function updateLead(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const id = String(req.params.id);

    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ message: 'Data pelanggan tidak ditemukan.' });
      return;
    }

    if (
      req.user?.role === 'PIC_CS' &&
      existing.picId !== null &&
      existing.picId !== req.user.id
    ) {
      res.status(403).json({ message: 'Anda tidak berwenang mengubah pelanggan ini.' });
      return;
    }

    const {
      name,
      phone,
      company,
      city,
      source,
      productInterest,
      status,
      priority,
      estimatedValue,
      nextFollowUpDate,
      notes,
      picId,
    } = req.body;

    const updateData: Prisma.LeadUncheckedUpdateInput = {};

    if (name !== undefined) updateData.name = String(name).trim();
    if (phone !== undefined) {
      const normalized = normalizeWhatsAppNumber(String(phone));
      if (normalized.length < 9) {
        res.status(400).json({ message: 'Format nomor WhatsApp tidak valid.' });
        return;
      }
      updateData.phone = normalized;
    }
    if (company !== undefined) updateData.company = company ? String(company).trim() : null;
    if (city !== undefined) updateData.city = city ? String(city).trim() : null;
    if (source !== undefined && VALID_SOURCES.includes(source)) updateData.source = source;
    if (productInterest !== undefined) {
      updateData.productInterest = productInterest ? String(productInterest).trim() : null;
    }
    if (status !== undefined && VALID_STATUSES.includes(status)) updateData.status = status;
    if (priority !== undefined && VALID_PRIORITIES.includes(priority)) {
      updateData.priority = priority;
    }
    if (estimatedValue !== undefined) {
      updateData.estimatedValue = Number.isFinite(Number(estimatedValue))
        ? Math.max(0, Math.round(Number(estimatedValue)))
        : 0;
    }
    if (nextFollowUpDate !== undefined) {
      updateData.nextFollowUpDate = nextFollowUpDate ? new Date(nextFollowUpDate) : null;
    }
    if (notes !== undefined) updateData.notes = notes ? String(notes).trim() : null;
    if (picId !== undefined && req.user?.role === 'ADMIN') {
      updateData.picId = picId || null;
    }

    const updated = await prisma.lead.update({
      where: { id },
      data: updateData,
      include: leadInclude,
    });

    // Catat perpindahan status otomatis ke timeline
    if (status && status !== existing.status && req.user) {
      await prisma.followUpLog.create({
        data: {
          leadId: id,
          userId: req.user.id,
          channel: 'NOTE',
          note: `Status pipeline diubah dari ${existing.status} menjadi ${status}.`,
        },
      });
    }

    res.json({ data: updated });
  } catch (error) {
    console.error('Update lead error:', error);
    res.status(500).json({ message: 'Gagal memperbarui data pelanggan.' });
  }
}

export async function deleteLead(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const id = String(req.params.id);

    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ message: 'Data pelanggan tidak ditemukan.' });
      return;
    }

    await prisma.lead.delete({ where: { id } });
    res.json({ message: 'Data pelanggan berhasil dihapus.' });
  } catch (error) {
    console.error('Delete lead error:', error);
    res.status(500).json({ message: 'Gagal menghapus data pelanggan.' });
  }
}

export async function addFollowUpLog(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const id = String(req.params.id);
    const { channel, note, nextFollowUpDate, status } = req.body;

    if (!note || !String(note).trim()) {
      res.status(400).json({ message: 'Catatan follow up wajib diisi.' });
      return;
    }

    const existing = await prisma.lead.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ message: 'Data pelanggan tidak ditemukan.' });
      return;
    }

    if (
      req.user?.role === 'PIC_CS' &&
      existing.picId !== null &&
      existing.picId !== req.user.id
    ) {
      res.status(403).json({ message: 'Anda tidak berwenang menambah log pada pelanggan ini.' });
      return;
    }

    const parsedNextDate = nextFollowUpDate ? new Date(nextFollowUpDate) : undefined;

    const log = await prisma.followUpLog.create({
      data: {
        leadId: id,
        userId: req.user!.id,
        channel: channel || 'WHATSAPP',
        note: String(note).trim(),
        nextFollowUpDate: parsedNextDate ?? null,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatarColor: true,
            role: true,
          },
        },
      },
    });

    const leadUpdate: Prisma.LeadUncheckedUpdateInput = {
      notes: String(note).trim(),
    };
    if (nextFollowUpDate !== undefined) {
      leadUpdate.nextFollowUpDate = nextFollowUpDate ? new Date(nextFollowUpDate) : null;
    }
    if (status && VALID_STATUSES.includes(status)) {
      leadUpdate.status = status;
    }

    const updatedLead = await prisma.lead.update({
      where: { id },
      data: leadUpdate,
      include: leadInclude,
    });

    res.status(201).json({ data: log, lead: updatedLead });
  } catch (error) {
    console.error('Add follow up log error:', error);
    res.status(500).json({ message: 'Gagal menyimpan catatan follow up.' });
  }
}

export async function getDailyReport(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const rawDate = typeof req.query.date === 'string' ? req.query.date : '';
    let targetDate = new Date();

    if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      const [y, m, d] = rawDate.split('-').map(Number);
      targetDate = new Date(y, m - 1, d);
    }

    const startOfDay = new Date(
      targetDate.getFullYear(),
      targetDate.getMonth(),
      targetDate.getDate(),
      0,
      0,
      0,
      0
    );
    const endOfDay = new Date(
      targetDate.getFullYear(),
      targetDate.getMonth(),
      targetDate.getDate(),
      23,
      59,
      59,
      999
    );

    const formattedDate = `${startOfDay.getFullYear()}-${String(
      startOfDay.getMonth() + 1
    ).padStart(2, '0')}-${String(startOfDay.getDate()).padStart(2, '0')}`;

    const roleScope = buildRoleScope(req);

    const [newLeads, wonLeads, lostLeads, overdueCount, followUpLogs, users] =
      await Promise.all([
        prisma.lead.findMany({
          where: {
            AND: [
              roleScope,
              { createdAt: { gte: startOfDay, lte: endOfDay } },
            ],
          },
          include: leadInclude,
          orderBy: { createdAt: 'desc' },
        }),
        prisma.lead.findMany({
          where: {
            AND: [
              roleScope,
              { status: 'CLOSED_WON' },
              { updatedAt: { gte: startOfDay, lte: endOfDay } },
            ],
          },
          include: leadInclude,
          orderBy: { updatedAt: 'desc' },
        }),
        prisma.lead.findMany({
          where: {
            AND: [
              roleScope,
              { status: 'CLOSED_LOST' },
              { updatedAt: { gte: startOfDay, lte: endOfDay } },
            ],
          },
          select: { id: true },
        }),
        prisma.lead.count({
          where: {
            AND: [
              roleScope,
              { status: { notIn: ['CLOSED_WON', 'CLOSED_LOST'] } },
              { nextFollowUpDate: { lte: endOfDay } },
            ],
          },
        }),
        prisma.followUpLog.findMany({
          where: {
            createdAt: { gte: startOfDay, lte: endOfDay },
            ...(req.user?.role === 'PIC_CS' ? { userId: req.user.id } : {}),
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                role: true,
                avatarColor: true,
              },
            },
            lead: {
              select: {
                id: true,
                customerCode: true,
                name: true,
                phone: true,
                company: true,
                status: true,
                estimatedValue: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.user.findMany({
          where: {
            isActive: true,
            ...(req.user?.role === 'PIC_CS' ? { id: req.user.id } : {}),
          },
          select: {
            id: true,
            name: true,
            role: true,
            avatarColor: true,
          },
          orderBy: [{ role: 'asc' }, { name: 'asc' }],
        }),
      ]);

    const newLeadsValue = newLeads.reduce(
      (sum, item) => sum + (item.estimatedValue || 0),
      0
    );
    const wonValue = wonLeads.reduce(
      (sum, item) => sum + (item.estimatedValue || 0),
      0
    );

    const bySource = VALID_SOURCES.map((source) => {
      const items = newLeads.filter((l) => l.source === source);
      return {
        source,
        count: items.length,
        totalValue: items.reduce((sum, l) => sum + (l.estimatedValue || 0), 0),
      };
    });

    const byPic = users.map((u) => {
      const picNewLeads = newLeads.filter((l) => l.picId === u.id);
      const picWonLeads = wonLeads.filter((l) => l.picId === u.id);
      const picLogs = followUpLogs.filter((log) => log.userId === u.id);

      return {
        userId: u.id,
        name: u.name,
        role: u.role,
        avatarColor: u.avatarColor,
        newLeadsCount: picNewLeads.length,
        followUpsCount: picLogs.length,
        wonCount: picWonLeads.length,
        wonValue: picWonLeads.reduce((sum, l) => sum + (l.estimatedValue || 0), 0),
      };
    });

    res.json({
      date: formattedDate,
      summary: {
        newLeadsCount: newLeads.length,
        newLeadsValue,
        followUpsCount: followUpLogs.length,
        wonCount: wonLeads.length,
        wonValue,
        lostCount: lostLeads.length,
        overdueCount,
      },
      bySource,
      byPic,
      newLeads,
      wonLeads,
      followUpLogs,
    });
  } catch (error) {
    console.error('Get daily report error:', error);
    res.status(500).json({ message: 'Gagal memuat laporan harian.' });
  }
}

export async function getCustomerAnalytics(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const roleScope = buildRoleScope(req);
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
    const endOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999
    );

    const day = now.getDay(); // 0=Minggu, 1=Senin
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

    const [
      totalCustomers,
      todayNewCount,
      weekNewCount,
      monthNewCount,
      dueOrOverdueCount,
      scheduledFutureCount,
      unscheduledCount,
    ] = await Promise.all([
      prisma.lead.count({ where: roleScope }),
      prisma.lead.count({
        where: { AND: [roleScope, { createdAt: { gte: startOfToday } }] },
      }),
      prisma.lead.count({
        where: { AND: [roleScope, { createdAt: { gte: startOfWeek } }] },
      }),
      prisma.lead.count({
        where: { AND: [roleScope, { createdAt: { gte: startOfMonth } }] },
      }),
      prisma.lead.count({
        where: {
          AND: [
            roleScope,
            { status: { notIn: ['CLOSED_WON', 'CLOSED_LOST'] } },
            { nextFollowUpDate: { lte: endOfToday } },
          ],
        },
      }),
      prisma.lead.count({
        where: {
          AND: [
            roleScope,
            { status: { notIn: ['CLOSED_WON', 'CLOSED_LOST'] } },
            { nextFollowUpDate: { gt: endOfToday } },
          ],
        },
      }),
      prisma.lead.count({
        where: {
          AND: [
            roleScope,
            { status: { notIn: ['CLOSED_WON', 'CLOSED_LOST'] } },
            { nextFollowUpDate: null },
          ],
        },
      }),
    ]);

    res.json({
      totalCustomers,
      todayNewCount,
      weekNewCount,
      monthNewCount,
      dueOrOverdueCount,
      scheduledFutureCount,
      unscheduledCount,
    });
  } catch (error) {
    console.error('Get customer analytics error:', error);
    res.status(500).json({ message: 'Gagal memuat statistik master pelanggan.' });
  }
}
