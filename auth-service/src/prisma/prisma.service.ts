import 'dotenv/config';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from 'custom-prisma-client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  constructor() {
    // Створюємо адаптер, як в інструкції
    const connectionString = `${process.env.DATABASE_URL}`;
    const adapter = new PrismaPg({ connectionString });
    
    // Передаємо адаптер у конструктор батьківського класу
    super({ adapter });
  }

  async onModuleInit() {
    // У режимі адаптера явний $connect часто не є обов'язковим, 
    // але для NestJS це хороша практика ініціалізації
    await this.$connect();
  }
}