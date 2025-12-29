import { Controller, Post, Body, UseGuards, Get, Patch, Delete, Param } from '@nestjs/common';
import { ResultsService } from './results.service';
import { ApiKeyGuard } from '../auth/api-key.guard';

@Controller('results')
export class ResultsController {
  constructor(private readonly resultsService: ResultsService) {}

  // Цей метод викликатиме Tournament Service, коли матч завершиться
  @UseGuards(ApiKeyGuard)
  @Post('process-match')
  reportMatch(@Body() body: { matchId: number; player1Id: number; player2Id: number; score1: number; score2: number }) {
    return this.resultsService.processMatchResult(body);
  }

  @Get('leaderboard')
  getLeaderboard() {
    return this.resultsService.getLeaderboard();
  }

  @Get('stats/:playerId')
  getPlayerStats(@Param('playerId') playerId: string) {
    return this.resultsService.getPlayerStats(+playerId);
  }

  // Скидання (DELETE)
  @UseGuards(ApiKeyGuard)
  @Delete('player/:id')
  resetPlayer(@Param('id') id: string) {
    return this.resultsService.resetPlayerStats(+id);
  }

  // Ручне правлення (PATCH)
  @UseGuards(ApiKeyGuard)
  @Patch('player/:id')
  adjustRating(@Param('id') id: string, @Body('rating') rating: number) {
    return this.resultsService.manualRatingAdjustment(+id, rating);
  }
}