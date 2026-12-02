import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function daysFromToday(offsetDays: number, hour = 10): Date {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function main() {
  console.log('Memulai seeding database SIMPEL CRM...');

  const passwordHash = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@simpel.id' },
    update: { name: 'Admin', role: 'ADMIN', isActive: true },
    create: {
      name: 'Admin',
      email: 'admin@simpel.id',
      passwordHash,
      role: 'ADMIN',
      phone: '628111000101',
      avatarColor: '#2563EB',
    },
  });

  const csNurul = await prisma.user.upsert({
    where: { email: 'nurul@simpel.id' },
    update: { name: 'Nurul Karimah', role: 'PIC_CS', isActive: true },
    create: {
      name: 'Nurul Karimah',
      email: 'nurul@simpel.id',
      passwordHash,
      role: 'PIC_CS',
      phone: '628122000202',
      avatarColor: '#059669',
    },
  });

  const now = new Date();
  const yyyymm = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;

  const sampleRecords = [
    {
      customerCode: `CUST-${yyyymm}-0001`,
      name: 'Andi Wijaya',
      phone: '6281234567890',
      company: 'CV Sinar Abadi Logistik',
      city: 'Surabaya',
      profileNote: 'Owner langsung yang ambil keputusan, responsif lewat WA siang hari.',
      source: 'WHATSAPP',
      productInterest: 'Paket Enterprise ERP + CRM',
      status: 'NEGOTIATION',
      priority: 'HIGH',
      estimatedValue: 45000000,
      nextFollowUpDate: daysFromToday(-1, 14),
      notes: 'Minta diskon 10% untuk kontrak tahunan, tunggu persetujuan direktur.',
      picId: csNurul.id,
    },
    {
      customerCode: `CUST-${yyyymm}-0002`,
      name: 'Dewi Lestari',
      phone: '6281398765432',
      company: 'Klinik Cantika Medika',
      city: 'Jakarta Selatan',
      profileNote: 'Kepala operasional klinik, butuh sistem antrean & follow up pasien.',
      source: 'INSTAGRAM',
      productInterest: 'Sistem Antrean & CRM Pasien',
      status: 'PROPOSAL',
      priority: 'HIGH',
      estimatedValue: 28000000,
      nextFollowUpDate: daysFromToday(0, 11),
      notes: 'Proposal sudah dikirim via WA & email, jadwal konfirmasi hari ini jam 11.',
      picId: csNurul.id,
    },
    {
      customerCode: `CUST-${yyyymm}-0003`,
      name: 'Hendra Gunawan',
      phone: '6285211223344',
      company: 'PT Karya Mandiri Tekstil',
      city: 'Bandung',
      profileNote: 'Tim sales 15 orang, fokus merapikan database prospek.',
      source: 'WEBSITE',
      productInterest: 'Paket Growth CRM (15 User)',
      status: 'QUALIFIED',
      priority: 'MEDIUM',
      estimatedValue: 18500000,
      nextFollowUpDate: daysFromToday(0, 15),
      notes: 'Sudah demo singkat, tertarik fitur Kanban & integrasi WhatsApp.',
      picId: csNurul.id,
    },
    {
      customerCode: `CUST-${yyyymm}-0004`,
      name: 'Nadia Putri',
      phone: '6287788990011',
      company: 'Kopi Kenangan Rasa',
      city: 'Yogyakarta',
      profileNote: 'Pemilik kedai kopi 3 cabang.',
      source: 'TIKTOK',
      productInterest: 'Paket Starter POS & Member',
      status: 'NEW_LEAD',
      priority: 'MEDIUM',
      estimatedValue: 7500000,
      nextFollowUpDate: daysFromToday(0, 13),
      notes: 'Baru masuk dari iklan TikTok, menanyakan daftar harga paket Starter.',
      picId: csNurul.id,
    },
    {
      customerCode: `CUST-${yyyymm}-0005`,
      name: 'Fajar Nugroho',
      phone: '6281566778899',
      company: 'Toko Bangunan Jaya Makmur',
      city: 'Semarang',
      profileNote: 'Referensi dari Pak Andi Wijaya.',
      source: 'REFERRAL',
      productInterest: 'Sistem Manajemen Stok & Lead',
      status: 'CONTACTED',
      priority: 'LOW',
      estimatedValue: 12000000,
      nextFollowUpDate: daysFromToday(2, 10),
      notes: 'Sudah disapa via WA, minta dihubungi lusa.',
      picId: csNurul.id,
    },
    {
      customerCode: `CUST-${yyyymm}-0006`,
      name: 'dr. Kartika Sari',
      phone: '6281899001122',
      company: 'Dental Care Harmoni',
      city: 'Tangerang',
      profileNote: 'Pelanggan loyal, potensial upgrade cabang kedua.',
      source: 'WHATSAPP',
      productInterest: 'Paket Growth CRM + Reminder WA',
      status: 'CLOSED_WON',
      priority: 'HIGH',
      estimatedValue: 24000000,
      nextFollowUpDate: daysFromToday(7, 10),
      notes: 'DP 50% sudah diterima. Jadwal onboarding tim CS minggu depan.',
      picId: csNurul.id,
    },
    {
      customerCode: `CUST-${yyyymm}-0007`,
      name: 'Reza Mahendra',
      phone: '6281277665544',
      company: 'Studio Arsitektur Ruang',
      city: 'Denpasar',
      profileNote: 'Fokus klien properti villa & komersial.',
      source: 'WEBSITE',
      productInterest: 'Custom CRM Properti',
      status: 'NEGOTIATION',
      priority: 'HIGH',
      estimatedValue: 35000000,
      nextFollowUpDate: daysFromToday(-2, 9),
      notes: 'Menunggu revisi ruang lingkup integrasi form website.',
      picId: csNurul.id,
    },
    {
      customerCode: `CUST-${yyyymm}-0008`,
      name: 'Maya Kusuma',
      phone: '6285744332211',
      company: 'Butik Hijab Azzahra',
      city: 'Bekasi',
      profileNote: 'Penjualan dominan via Instagram & WhatsApp.',
      source: 'INSTAGRAM',
      productInterest: 'Paket Starter CRM CS',
      status: 'CLOSED_WON',
      priority: 'MEDIUM',
      estimatedValue: 9500000,
      nextFollowUpDate: null,
      notes: 'Lunas pembayaran paket tahunan. Akun aktif.',
      picId: csNurul.id,
    },
    {
      customerCode: `CUST-${yyyymm}-0009`,
      name: 'Dedi Setiawan',
      phone: '6281911223344',
      company: 'Bengkel Otomotif Prima',
      city: 'Malang',
      profileNote: 'Kontak dari pameran UMKM Jatim.',
      source: 'OFFLINE',
      productInterest: 'Aplikasi Servis & Follow Up Pelanggan',
      status: 'CONTACTED',
      priority: 'MEDIUM',
      estimatedValue: 15000000,
      nextFollowUpDate: daysFromToday(1, 10),
      notes: 'Ketemu di pameran UMKM, tertarik coba demo besok pagi.',
      picId: csNurul.id,
    },
    {
      customerCode: `CUST-${yyyymm}-0010`,
      name: 'Lina Marlina',
      phone: '6281299887766',
      company: 'Catering Nusantara Berkah',
      city: 'Depok',
      profileNote: 'Catering korporat harian & event.',
      source: 'WHATSAPP',
      productInterest: 'Paket Starter CRM CS',
      status: 'NEW_LEAD',
      priority: 'HIGH',
      estimatedValue: 8500000,
      nextFollowUpDate: daysFromToday(0, 16),
      notes: 'Ingin merapikan data pesanan catering korporat sebelum akhir bulan.',
      picId: csNurul.id,
    },
    {
      customerCode: `CUST-${yyyymm}-0011`,
      name: 'Bambang Hermawan',
      phone: '6281122334455',
      company: 'PT Global Ekspor Indo',
      city: 'Jakarta Utara',
      profileNote: 'Perusahaan ekspor, siklus keputusan kuartalan.',
      source: 'WEBSITE',
      productInterest: 'Paket Enterprise CRM',
      status: 'CLOSED_LOST',
      priority: 'LOW',
      estimatedValue: 50000000,
      nextFollowUpDate: null,
      notes: 'Budget ditunda ke kuartal depan, tetap jaga silaturahmi.',
      picId: admin.id,
    },
    {
      customerCode: `CUST-${yyyymm}-0012`,
      name: 'Rina Oktaviani',
      phone: '6285677889900',
      company: 'Lembaga Kursus Bahasa Cerdas',
      city: 'Bogor',
      profileNote: 'Memiliki 4 cabang kursus di Jabodetabek.',
      source: 'TIKTOK',
      productInterest: 'Paket Growth CRM Pendaftaran Siswa',
      status: 'PROPOSAL',
      priority: 'MEDIUM',
      estimatedValue: 16000000,
      nextFollowUpDate: daysFromToday(3, 14),
      notes: 'Proposal sudah diterima kepala cabang, review internal 3 hari.',
      picId: csNurul.id,
    },
  ];

  for (const item of sampleRecords) {
    const customer = await prisma.customer.upsert({
      where: { customerCode: item.customerCode },
      update: {},
      create: {
        customerCode: item.customerCode,
        name: item.name,
        phone: item.phone,
        company: item.company,
        city: item.city,
        notes: item.profileNote,
      },
    });

    const existingLead = await prisma.lead.findFirst({
      where: {
        customerId: customer.id,
        productInterest: item.productInterest,
      },
    });

    if (!existingLead) {
      const lead = await prisma.lead.create({
        data: {
          customerId: customer.id,
          customerCode: customer.customerCode,
          name: customer.name,
          phone: customer.phone,
          company: customer.company,
          city: customer.city,
          source: item.source,
          productInterest: item.productInterest,
          status: item.status,
          priority: item.priority,
          estimatedValue: item.estimatedValue,
          nextFollowUpDate: item.nextFollowUpDate,
          notes: item.notes,
          picId: item.picId,
        },
      });

      if (lead.picId) {
        await prisma.followUpLog.create({
          data: {
            leadId: lead.id,
            userId: lead.picId,
            channel: 'WHATSAPP',
            note: `Kontak awal & pencatatan kebutuhan: ${lead.notes || 'Prospek baru masuk ke Workspace.'}`,
            nextFollowUpDate: lead.nextFollowUpDate,
          },
        });
      }
    }
  }

  console.log('Seeding selesai!');
  console.log('Akun Login:');
  console.log('  Admin          : admin@simpel.id / password123');
  console.log('  Nurul Karimah  : nurul@simpel.id / password123');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
