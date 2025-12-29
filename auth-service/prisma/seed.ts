import { PrismaClient } from 'custom-prisma-client';
import * as bcrypt from 'bcrypt';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';


const connectionString = `${process.env.DATABASE_URL}`;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Start seeding...');
  
  const password = await bcrypt.hash('123456', 10);

  // 1. ADMIN
  const admin = await prisma.user.upsert({
    where: { email: 'admin@mail.com' },
    update: {},
    create: {
      email: 'admin@mail.com',
      password,
      role: 'ADMIN',
      firstName: 'Super',
      lastName: 'Admin',
    },
  });

  // 2. ORGANIZER
  const organizer = await prisma.user.upsert({
    where: { email: 'organizer@mail.com' },
    update: {},
    create: {
      email: 'organizer@mail.com',
      password,
      role: 'ORGANIZER',
      firstName: 'Ivan',
      lastName: 'Organizer',
    },
  });

  // 3. REFEREE
  const referee = await prisma.user.upsert({
    where: { email: 'referee@mail.com' },
    update: {},
    create: {
      email: 'referee@mail.com',
      password,
      role: 'REFEREE',
      firstName: 'Petro',
      lastName: 'Whistle',
    },
  });

  // 4. PLAYER
  const player = await prisma.user.upsert({
    where: { email: 'player@mail.com' },
    update: {},
    create: {
      email: 'player@mail.com',
      password,
      role: 'PLAYER',
      firstName: 'Vasyl',
      lastName: 'Player',
    },
  });

  console.log('Seeding finished.');
  console.log({ admin, organizer, referee, player });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });