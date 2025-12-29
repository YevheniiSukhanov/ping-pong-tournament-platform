import { 
  Controller, Get, Post, Patch, Delete, 
  Body, Param, Headers, HttpException 
} from '@nestjs/common';
import { AppService } from './app.service';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom } from 'rxjs';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly httpService: HttpService,
    private readonly config: ConfigService,
  ) {}

  // 🏆 1. РОЗУМНИЙ ЕНДПОІНТ (Агрегація)
  @Get('tournaments/:id')
  getTournament(@Param('id') id: string) {
    return this.appService.getTournament(id);
  }


  // Для входу і реєстрації ми просто пересилаємо дані в Auth Service
  
  @Post('auth/login')
  async login(@Body() body: any) {
    const url = `${this.config.get('AUTH_SERVICE_URL')}/auth/login`;
    const res = await lastValueFrom(this.httpService.post(url, body));
    return res.data;
  }

  @Post('auth/register')
  async register(@Body() body: any) {
    const url = `${this.config.get('AUTH_SERVICE_URL')}/auth/register`;
    const res = await lastValueFrom(this.httpService.post(url, body));
    return res.data;
  }

  // Для списку турнірів (простий проксі)
  @Get('tournaments')
  async getTournaments() {
    const url = `${this.config.get('TOURNAMENT_SERVICE_URL')}/tournaments`;
    const res = await lastValueFrom(this.httpService.get(url));
    return res.data;
  }

  @Get('leaderboard')
  getLeaderboard() {
    return this.appService.getLeaderboard();
  }

  @Get('users/:id/full-profile')
  getFullProfile(@Param('id') id: string) {
    return this.appService.getFullUserProfile(+id);
  }

  // СТВОРЕННЯ ТУРНІРУ
  @Post('tournaments')
  createTournament(@Body() body: any, @Headers('authorization') token: string) {
    return this.appService.createTournament(body, token);
  }

  // ВХІД У ТУРНІР
  @Post('tournaments/:id/join')
  joinTournament(@Param('id') id: string, @Headers('authorization') token: string) {
    return this.appService.joinTournament(id, token);
  }

  // СТАРТ ТУРНІРУ
  @Post('tournaments/:id/start')
  startTournament(@Param('id') id: string, @Headers('authorization') token: string) {
    return this.appService.startTournament(id, token);
  }

  // ВИДАЛЕННЯ ТУРНІРУ
  @Delete('tournaments/:id')
  deleteTournament(@Param('id') id: string, @Headers('authorization') token: string) {
    return this.appService.deleteTournament(id, token);
  }

  // 👇 5. ОНОВЛЕННЯ РАХУНКУ (СУДДЯ)
  @Patch('matches/:id')
  updateMatch(
    @Param('id') id: string, 
    @Body() body: any, 
    @Headers('authorization') token: string
  ) {
    return this.appService.updateMatch(id, body, token);
  }

  // 👇 6. ОНОВЛЕННЯ ПРОФІЛЮ
  @Patch('users/profile')
  updateProfile(@Body() body: any, @Headers('authorization') token: string) {
    return this.appService.updateProfile(body, token);
  }

  // 👇 ДОДАЙ ЦЕЙ ЕНДПОІНТ
  @Get('users/profile')
  getProfile(@Headers('authorization') token: string) {
    return this.appService.getProfile(token);
  }
}