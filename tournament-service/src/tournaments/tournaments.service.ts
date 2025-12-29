import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateTournamentDto } from './dto/create-tournament.dto';
import { UpdateTournamentDto } from './dto/update-tournament.dto';
import { PrismaService } from '../prisma/prisma.service';
import { JoinTournamentDto } from './dto/join-tournament.dto';
import { CreateMatchDto } from './dto/create-match.dto';
import { UpdateMatchResultDto } from './dto/update-match-result.dto';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class TournamentsService {
  constructor(
    private prisma: PrismaService,
    private httpService: HttpService,
    private config: ConfigService,
  ) {}

  create(createTournamentDto: CreateTournamentDto) {
    return this.prisma.tournament.create({
      data: {
        name: createTournamentDto.name,
        startDate: new Date(createTournamentDto.startDate),
        status: 'PLANNED',
      },
    });
  }

  async addParticipant(tournamentId: number, dto: JoinTournamentDto) {
    // 1. Перевіряємо, чи існує турнір
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
    });

    if (!tournament) {
      throw new NotFoundException(`Турнір з ID ${tournamentId} не знайдено`);
    }

    // 2. Перевіряємо, чи гравець вже не в списку
    const existingEntry = await this.prisma.tournamentParticipant.findUnique({
      where: {
        tournamentId_playerId: {
          tournamentId: tournamentId,
          playerId: dto.playerId,
        },
      },
    });

    if (existingEntry) {
      throw new BadRequestException(`Гравець ${dto.playerId} вже бере участь у цьому турнірі`);
    }

    // 3. Додаємо запис
    return this.prisma.tournamentParticipant.create({
      data: {
        tournamentId: tournamentId,
        playerId: dto.playerId,
      },
    });
  }

// Створення матчу (Ручне або автоматичне)
  async createMatch(tournamentId: number, dto: CreateMatchDto) {
    // Тут можна додати перевірку, чи ці гравці реально зареєстровані в турнірі
    // Але для швидкості поки пропустимо

    return this.prisma.match.create({
      data: {
        tournamentId: tournamentId,
        player1Id: dto.player1Id,
        player2Id: dto.player2Id,
        status: 'scheduled', // Початковий статус
        score1: 0,
        score2: 0,
      },
    });
  }

  // Оновлення результату (Робота судді)
  async updateMatchResult(matchId: number, dto: UpdateMatchResultDto) {
    // 1. Перевіряємо, чи існує матч
    const matchCheck = await this.prisma.match.findUnique({
       where: { id: matchId },
    });
    if (!matchCheck) throw new NotFoundException(`Match ${matchId} not found`);

    // 2. Визначаємо новий статус
    // Якщо прийшли обидва рахунки (і вони не null), то статус АВТОМАТИЧНО стає COMPLETED
    const hasScore = (dto.score1 !== undefined && dto.score1 !== null) && 
                     (dto.score2 !== undefined && dto.score2 !== null);
    
    // Якщо статус не передали явно, але є рахунок -> ставимо COMPLETED.
    const newStatus = dto.status ? dto.status : (hasScore ? 'COMPLETED' : matchCheck.status);

    // 3. Оновлюємо матч у БД
    const updatedMatch = await this.prisma.match.update({
      where: { id: matchId },
      data: {
        score1: dto.score1 !== undefined ? Number(dto.score1) : matchCheck.score1,
        score2: dto.score2 !== undefined ? Number(dto.score2) : matchCheck.score2,
        status: newStatus,
      },
    });


    // Тільки якщо статус став COMPLETED, а до цього він таким не був (щоб не накручувати рейтинг при повторному збереженні)
    if (updatedMatch.status === 'COMPLETED' && matchCheck.status !== 'COMPLETED') {
       await this.syncResultToRatingService(updatedMatch);
    }

    return updatedMatch;
  }

  // Отримання всіх турнірів
  async findAll() {
    return this.prisma.tournament.findMany({
      include: {
        participants: true, // Показати ID учасників
        matches: true, // Показати список матчів
      },
      orderBy: {
        startDate: 'desc', // Сортуємо: нові зверху
      },
    });
  }

  // Отримання одного турніру за ID
  async findOne(id: number) {
    const tournament = await this.prisma.tournament.findUnique({
      where: { id },
      include: {
        participants: true,
        matches: true,
      },
    });

    // Якщо турнір не знайдено — викидаємо помилку 404
    if (!tournament) {
      throw new NotFoundException(`Турнір з ID ${id} не знайдено`);
    }

    return tournament;
  }

  // Отримати список учасників турніру
  async getParticipants(tournamentId: number) {
    // Спочатку перевіримо, чи існує сам турнір
    await this.findOne(tournamentId);

    return this.prisma.tournamentParticipant.findMany({
      where: { tournamentId },
      select: {
        playerId: true, // Нам потрібні тільки ID гравців
      },
    });
  }

  // 1. Оновлення турніру
  async update(id: number, updateTournamentDto: UpdateTournamentDto) {
    // Перевіряємо існування (опціонально, prisma і так кине помилку, але так гарніше)
    await this.findOne(id); 

    return this.prisma.tournament.update({
      where: { id },
      data: {
        name: updateTournamentDto.name,
        // Якщо дата передана — конвертуємо, якщо ні — undefined
        startDate: updateTournamentDto.startDate ? new Date(updateTournamentDto.startDate) : undefined,
        status: updateTournamentDto.status,
      },
    });
  }

  // 2. Видалення турніру
  async remove(id: number) {
    await this.findOne(id);

    // Увага: Через зв'язки (Foreign Keys) спершу треба видалити матчі та учасників,
    // АБО налаштувати Cascade Delete в Prisma Schema.
    // Для надійності зробимо транзакцію видалення:
    return this.prisma.$transaction([
      // Видаляємо зв'язані матчі
      this.prisma.match.deleteMany({ where: { tournamentId: id } }),
      // Видаляємо учасників
      this.prisma.tournamentParticipant.deleteMany({ where: { tournamentId: id } }),
      // Видаляємо сам турнір
      this.prisma.tournament.delete({ where: { id } }),
    ]);
  }

  // 3. Видалення матчу
  async removeMatch(matchId: number) {
    return this.prisma.match.delete({
      where: { id: matchId },
    });
  }

  // 4. Видалення учасника (Kick player)
  async removeParticipant(tournamentId: number, playerId: number) {
    return this.prisma.tournamentParticipant.delete({
      where: {
        tournamentId_playerId: { // Композитний ключ
          tournamentId,
          playerId,
        },
      },
    });
  }

  async joinTournament(tournamentId: number, playerId: number) {
    // 1. Перевіряємо, чи турнір існує і чи він PLANNED
    const tournament = await this.prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: { participants: true } // Важливо завантажити учасників для перевірки
    });

    if (!tournament) {
       throw new Error('Tournament not found');
    }

    if (tournament.status !== 'PLANNED') {
       throw new Error('Registration is closed (Tournament already started or finished)');
    }

    // 2. Перевіряємо, чи гравець вже не записаний
    const isAlreadyJoined = tournament.participants.some(p => p.playerId === playerId);
    if (isAlreadyJoined) {
       throw new Error('Player already joined');
    }

    // 3. Записуємо
    return this.prisma.tournamentParticipant.create({
      data: {
        tournamentId,
        playerId
      }
    });
  }

  async startTournament(id: number) {
    // 1. Отримуємо турнір з учасниками
    const tournament = await this.prisma.tournament.findUnique({
      where: { id },
      include: { participants: true },
    });

    if (!tournament) throw new Error('Tournament not found');
    if (tournament.status !== 'PLANNED') throw new Error('Tournament already started or finished');
    
    const participants = tournament.participants;
    if (participants.length < 2) throw new Error('Not enough participants (need at least 2)');

    // 2. Генерація матчів (Проста логіка: 1-й з 2-м, 3-й з 4-м...)
    const matchesToCreate = [];
    
    for (let i = 0; i < participants.length; i += 2) {
      // Якщо є пара (останній гравець може залишитися без пари, якщо непарна кількість)
      if (i + 1 < participants.length) {
        matchesToCreate.push({
          tournamentId: id,
          player1Id: participants[i].playerId,
          player2Id: participants[i + 1].playerId,
          status: 'PENDING', // Матч очікує гри
        });
      }
    }

    // 3. Виконуємо транзакцію: змінюємо статус турніру і створюємо матчі
    return this.prisma.$transaction([
      this.prisma.tournament.update({
        where: { id },
        data: { status: 'IN_PROGRESS' },
      }),
      this.prisma.match.createMany({
        data: matchesToCreate,
      }),
    ]);
  }

  async updateMatch(matchId: number, dto: any) {
    // 1. Готуємо дані для оновлення
    const updateData: any = {};

    // Перевіряємо, чи прийшли очки (навіть якщо це 0)
    // Важливо: перевіряємо null і undefined, бо 0 - це валідне значення
    const hasScore1 = dto.score1 !== undefined && dto.score1 !== null;
    const hasScore2 = dto.score2 !== undefined && dto.score2 !== null;

    if (hasScore1) updateData.score1 = Number(dto.score1); // Гарантуємо число
    if (hasScore2) updateData.score2 = Number(dto.score2); // Гарантуємо число

    // Логіка статусу: Якщо є обидва рахунки -> COMPLETED, інакше -> те що прийшло або лишаємо старий
    if (hasScore1 && hasScore2) {
      updateData.status = 'COMPLETED';
    } else if (dto.status) {
      updateData.status = dto.status;
    }

    // 2. Оновлюємо матч у базі
    const match = await this.prisma.match.update({
      where: { id: matchId },
      data: updateData,
    });

    // 3. Якщо матч став завершеним — повідомляємо Results Service
    if (match.status === 'COMPLETED') {
       await this.syncResultToRatingService(match);
    }

    return match;
  }

  private async syncResultToRatingService(match: any) {
    try {
      const url = this.config.getOrThrow<string>('RESULTS_SERVICE_URL');
      const apiKey = this.config.getOrThrow<string>('INTERNAL_API_KEY');

      const payload = {
        matchId: match.id,
        player1Id: match.player1Id,
        player2Id: match.player2Id,
        score1: match.score1,
        score2: match.score2
      };

      console.log(`Sending match result to ${url}/results/process-match`, payload);

      await lastValueFrom(
        this.httpService.post(`${url}/results/process-match`, payload, {
          headers: { 'x-api-key': apiKey },
        })
      );
      
      console.log('Rating updated successfully');

    } catch (e) {
      console.error('Failed to sync rating:', e.message);
      if (e.response) {
        console.error('Server responded with:', e.response.data);
      }
    }
  }
}
