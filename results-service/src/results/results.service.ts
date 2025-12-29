import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ResultsService {
  constructor(private prisma: PrismaService) {}

  // 1. Обробка результату матчу
  async processMatchResult(dto: { matchId: number; player1Id: number; player2Id: number; score1: number; score2: number }) {
    // Перевіряємо, чи ми вже не обробляли цей матч
    const existing = await this.prisma.matchResult.findUnique({
      where: { matchId: dto.matchId },
    });
    if (existing) return { message: 'Match already processed' };

    // Зберігаємо результат
    await this.prisma.matchResult.create({
      data: {
        matchId: dto.matchId,
        player1Id: dto.player1Id,
        player2Id: dto.player2Id,
        score1: dto.score1,
        score2: dto.score2,
        processed: true,
      },
    });

    // Оновлюємо рейтинги
    await this.updateRatings(dto.player1Id, dto.player2Id, dto.score1, dto.score2, dto.matchId);
    
    return { message: 'Ratings updated successfully' };
  }

  // Логіка перерахунку (Приватний метод)
  private async updateRatings(p1Id: number, p2Id: number, s1: number, s2: number, matchId: number) {
    // Отримуємо поточні рейтинги (або створюємо дефолтні)
    const p1 = await this.getOrCreatePlayer(p1Id);
    const p2 = await this.getOrCreatePlayer(p2Id);

    // Визначаємо переможця
    const p1IsWinner = s1 > s2;
    
    const changeP1 = p1IsWinner ? 20 : -10;
    const changeP2 = p1IsWinner ? -10 : 20;

    // Транзакція оновлення
    await this.prisma.$transaction([
      // Оновлюємо гравця 1
      this.prisma.playerRating.update({
        where: { playerId: p1Id },
        data: {
          rating: p1.rating + changeP1,
          wins: p1IsWinner ? p1.wins + 1 : p1.wins,
          losses: p1IsWinner ? p1.losses : p1.losses + 1,
          matchesPlayed: p1.matchesPlayed + 1,
        },
      }),
      // Оновлюємо гравця 2
      this.prisma.playerRating.update({
        where: { playerId: p2Id },
        data: {
          rating: p2.rating + changeP2,
          wins: !p1IsWinner ? p2.wins + 1 : p2.wins,
          losses: !p1IsWinner ? p2.losses : p2.losses + 1,
          matchesPlayed: p2.matchesPlayed + 1,
        },
      }),
      // Записуємо історію
      this.prisma.ratingHistory.create({
        data: { playerId: p1Id, matchId, ratingBefore: p1.rating, ratingAfter: p1.rating + changeP1, change: changeP1 },
      }),
      this.prisma.ratingHistory.create({
        data: { playerId: p2Id, matchId, ratingBefore: p2.rating, ratingAfter: p2.rating + changeP2, change: changeP2 },
      }),
    ]);
  }

  // Допоміжний метод
  private async getOrCreatePlayer(playerId: number) {
    let player = await this.prisma.playerRating.findUnique({ where: { playerId } });
    if (!player) {
      player = await this.prisma.playerRating.create({
        data: { playerId, rating: 1000 },
      });
    }
    return player;
  }

  // 2. Отримання лідерборду (ТОП гравців)
  async getLeaderboard() {
    return this.prisma.playerRating.findMany({
      orderBy: { rating: 'desc' },
      take: 10, // ТОП-10
    });
  }

  // 3. Статистика гравця
  async getPlayerStats(playerId: number) {
    const stats = await this.prisma.playerRating.findUnique({ where: { playerId } });
    const history = await this.prisma.ratingHistory.findMany({
      where: { playerId },
      orderBy: { createdAt: 'desc' },
      take: 5, // Останні 5 ігор
    });
    return { stats, history };
  }

  // 4. (ADMIN) Скинути статистику гравця
  async resetPlayerStats(playerId: number) {
    return this.prisma.$transaction([
      // Видаляємо історію
      this.prisma.ratingHistory.deleteMany({ where: { playerId } }),
      // Скидаємо рейтинг до дефолту
      this.prisma.playerRating.update({
        where: { playerId },
        data: {
          rating: 1000,
          wins: 0,
          losses: 0,
          matchesPlayed: 0,
        },
      }),
    ]);
  }

  // 5. (ADMIN) Ручне коригування рейтингу
  async manualRatingAdjustment(playerId: number, newRating: number) {
     const player = await this.getOrCreatePlayer(playerId);
     const change = newRating - player.rating;

     return this.prisma.$transaction([
       this.prisma.playerRating.update({
         where: { playerId },
         data: { rating: newRating },
       }),
       // Записуємо в історію, що це було ручне втручання (matchId: 0 або -1)
       this.prisma.ratingHistory.create({
         data: {
           playerId,
           matchId: 0, // 0 означає "Адмінська правка"
           ratingBefore: player.rating,
           ratingAfter: newRating,
           change: change,
         },
       }),
     ]);
  }
}