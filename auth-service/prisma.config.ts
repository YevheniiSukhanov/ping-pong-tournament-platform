// prisma.config.ts
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  // Вказуємо шлях до міграцій
  migrations: {
    path: 'prisma/migrations',
    seed: 'ts-node prisma/seed.ts',
  },
  // URL тепер береться тут, а не в схемі
  datasource: {
    url: env('DATABASE_URL'),
  },
});
