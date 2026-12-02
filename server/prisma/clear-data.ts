import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.followUpLog.deleteMany({});
  await prisma.lead.deleteMany({});
  await prisma.customer.deleteMany({});

  const [users, customers, leads, followUpLogs] = await Promise.all([
    prisma.user.count(),
    prisma.customer.count(),
    prisma.lead.count(),
    prisma.followUpLog.count(),
  ]);

  console.log('Database berhasil dibersihkan:', {
    users,
    customers,
    leads,
    followUpLogs,
  });
}

main()
  .catch((err) => {
    console.error('Gagal membersihkan data:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
