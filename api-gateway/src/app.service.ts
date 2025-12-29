import { Injectable, HttpException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class AppService {
  private authUrl: string;
  private tourUrl: string;
  private resultsUrl: string;
  private apiKey: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly config: ConfigService,
  ) {
    // Ініціалізуємо змінні (getOrThrow гарантує, що вони є)
    this.authUrl = this.config.getOrThrow<string>('AUTH_SERVICE_URL');
    this.tourUrl = this.config.getOrThrow<string>('TOURNAMENT_SERVICE_URL');
    this.resultsUrl = this.config.getOrThrow<string>('RESULTS_SERVICE_URL');
    this.apiKey = this.config.getOrThrow<string>('INTERNAL_API_KEY');
  }

  // ОТРИМАТИ ТУРНІР (З іменами)
  async getTournament(id: string) {
    try {
      const tournamentRes = await lastValueFrom(
        this.httpService.get(`${this.tourUrl}/tournaments/${id}`)
      );
      const tournament = tournamentRes.data;

      const userIds = new Set<number>();
      tournament.participants?.forEach((p: any) => userIds.add(p.playerId));
      tournament.matches?.forEach((m: any) => {
        userIds.add(m.player1Id);
        userIds.add(m.player2Id);
      });

      if (userIds.size === 0) return tournament;

      const usersRes = await lastValueFrom(
        this.httpService.post(
          `${this.authUrl}/users/bulk`,
          { ids: Array.from(userIds) },
          { headers: { 'x-api-key': this.apiKey } }
        )
      );
      
      const userMap = {};
      usersRes.data.forEach((u: any) => { userMap[u.id] = u; });

      if (tournament.participants) {
        tournament.participants = tournament.participants.map((p: any) => ({
          ...p,
          player: userMap[p.playerId] || { firstName: 'Unknown' },
        }));
      }

      if (tournament.matches) {
        tournament.matches = tournament.matches.map((m: any) => ({
          ...m,
          player1: userMap[m.player1Id] || { firstName: 'Deleted' },
          player2: userMap[m.player2Id] || { firstName: 'Deleted' },
        }));
      }

      return tournament;
    } catch (error: any) {
      throw new HttpException(error.response?.data || 'Error', error.response?.status || 500);
    }
  }

  // ЛІДЕРБОРД (З іменами)
  async getLeaderboard() {
    try {
      // 1. Беремо рейтинг
      const ratingRes = await lastValueFrom(
        this.httpService.get(`${this.resultsUrl}/results/leaderboard`)
      );
      const leaders = ratingRes.data;

      if (!leaders.length) return [];

      // 2. Беремо імена
      const userIds = leaders.map((l: any) => l.playerId);
      const usersRes = await lastValueFrom(
        this.httpService.post(
          `${this.authUrl}/users/bulk`,
          { ids: userIds },
          { headers: { 'x-api-key': this.apiKey } }
        )
      );

      const userMap = {};
      usersRes.data.forEach((u: any) => { userMap[u.id] = u; });

      // 3. Об'єднуємо
      return leaders.map((leader: any) => ({
        ...leader,
        player: userMap[leader.playerId] || { firstName: 'Unknown' }
      }));
    } catch (e) {
      return []; // Якщо помилка, повертаємо порожній список
    }
  }

  // СУПЕР-ПРОФІЛЬ
  async getFullUserProfile(userId: number) {
    try {
      // Ми огортаємо кожен запит у lastValueFrom, щоб Promise.all отримав проміси, а не потоки.
      const [userRes, statsRes] = await Promise.all([
        lastValueFrom(
          this.httpService.post(
            `${this.authUrl}/users/bulk`,
            { ids: [userId] },
            { headers: { 'x-api-key': this.apiKey } }
          )
        ),
        lastValueFrom(
          this.httpService.get(`${this.resultsUrl}/results/stats/${userId}`)
        )
      ]);

      const user = userRes.data[0];
      const stats = statsRes.data;

      if (!user) throw new HttpException('User not found', 404);

      return {
        info: user,
        stats: stats.stats,
        history: stats.history
      };

    } catch (error: any) {
      console.error(error);
      throw new HttpException('Could not load profile', 500);
    }
  }

  // ХЕЛПЕР: Створення заголовків з токеном
  private getAuthHeaders(token: string) {
    return {
      headers: { Authorization: token },
    };
  }

  // --- МЕТОДИ ДЛЯ ТУРНІРІВ (Proxy) ---

  async createTournament(data: any, token: string) {
    const res = await lastValueFrom(
      this.httpService.post(`${this.tourUrl}/tournaments`, data, this.getAuthHeaders(token))
    );
    return res.data;
  }

  async joinTournament(tournamentId: string, token: string) {
    const res = await lastValueFrom(
      this.httpService.post(`${this.tourUrl}/tournaments/${tournamentId}/join`, {}, this.getAuthHeaders(token))
    );
    return res.data;
  }

  async startTournament(tournamentId: string, token: string) {
    const res = await lastValueFrom(
      this.httpService.post(`${this.tourUrl}/tournaments/${tournamentId}/start`, {}, this.getAuthHeaders(token))
    );
    return res.data;
  }

  async deleteTournament(tournamentId: string, token: string) {
    const res = await lastValueFrom(
      this.httpService.delete(`${this.tourUrl}/tournaments/${tournamentId}`, this.getAuthHeaders(token))
    );
    return res.data;
  }

  // --- МЕТОДИ ДЛЯ МАТЧІВ (Proxy) ---

  async updateMatch(matchId: string, data: any, token: string) {
    const res = await lastValueFrom(
      this.httpService.patch(`${this.tourUrl}/tournaments/matches/${matchId}`, data, this.getAuthHeaders(token))
    );
    return res.data;
  }

  // --- МЕТОДИ ДЛЯ ЮЗЕРА (Proxy) ---

  async updateProfile(data: any, token: string) {
    const res = await lastValueFrom(
      this.httpService.patch(`${this.authUrl}/users/profile`, data, this.getAuthHeaders(token))
    );
    return res.data;
  }

  async getProfile(token: string) {
    const res = await lastValueFrom(
      this.httpService.get(`${this.authUrl}/users/profile`, {
        headers: { Authorization: token },
      })
    );
    return res.data;
  }
}