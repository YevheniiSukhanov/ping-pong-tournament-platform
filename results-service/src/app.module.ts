import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ResultsModule } from './results/results.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [ResultsModule, PrismaModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
