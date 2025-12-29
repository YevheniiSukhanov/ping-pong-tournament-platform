import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  ParseIntPipe,
} from '@nestjs/common';
import { TournamentsService } from './tournaments.service';
import { CreateTournamentDto } from './dto/create-tournament.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { JoinTournamentDto } from './dto/join-tournament.dto';
import { CreateMatchDto } from './dto/create-match.dto';
import { UpdateMatchResultDto } from './dto/update-match-result.dto';
import { UpdateTournamentDto } from './dto/update-tournament.dto';

@Controller('tournaments')
export class TournamentsController {
  constructor(private readonly tournamentsService: TournamentsService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ORGANIZER')
  @Post()
  create(@Body() createTournamentDto: CreateTournamentDto) {
    return this.tournamentsService.create(createTournamentDto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ORGANIZER')
  @Post(':id/participants')
  addParticipant(
    @Param('id') id: string,
    @Body() joinTournamentDto: JoinTournamentDto,
  ) {
    return this.tournamentsService.addParticipant(+id, joinTournamentDto);
  }

  // ГРАВЕЦЬ ЗАПИСУЄ САМ СЕБЕ
  // Тут НЕМАЄ @Roles('ORGANIZER'), тільки перевірка токена
  @UseGuards(JwtAuthGuard) 
  @Post(':id/join')
  async join(@Param('id', ParseIntPipe) id: number, @Request() req) {
    // Ми беремо ID гравця з ТОКЕНА (req.user.userId)
    return this.tournamentsService.joinTournament(id, req.user.userId);
  }

  // Отримати список учасників
  @Get(':id/participants')
  getParticipants(@Param('id') id: string) {
    return this.tournamentsService.getParticipants(+id);
  }

  // Створити матч (Організатор)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ORGANIZER')
  @Post(':id/matches')
  createMatch(
    @Param('id') id: string,
    @Body() createMatchDto: CreateMatchDto,
  ) {
    return this.tournamentsService.createMatch(+id, createMatchDto);
  }

  // Записати результат (Суддя або Організатор)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ORGANIZER', 'REFEREE')
  @Patch('matches/:matchId') 
  updateMatchResult(
    @Param('matchId') matchId: string,
    @Body() dto: UpdateMatchResultDto,
  ) {
    return this.tournamentsService.updateMatchResult(+matchId, dto);
  }

  @Get()
  findAll() {
    return this.tournamentsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.tournamentsService.findOne(+id);
  }

  // Оновлення турніру
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ORGANIZER')
  @Patch(':id')
  update(@Param('id') id: string, @Body() updateTournamentDto: UpdateTournamentDto) {
    return this.tournamentsService.update(+id, updateTournamentDto);
  }

  // Видалення турніру
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ORGANIZER')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.tournamentsService.remove(+id);
  }

  // Видалення матчу
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ORGANIZER')
  @Delete('matches/:matchId')
  removeMatch(@Param('matchId') matchId: string) {
    return this.tournamentsService.removeMatch(+matchId);
  }

  // Видалення учасника
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ORGANIZER')
  @Delete(':id/participants/:playerId')
  removeParticipant(
    @Param('id') id: string,
    @Param('playerId') playerId: string,
  ) {
    return this.tournamentsService.removeParticipant(+id, +playerId);
  }

  // СТАРТ ТУРНІРУ (Тільки Організатор)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ORGANIZER')
  @Post(':id/start')
  async start(@Param('id', ParseIntPipe) id: number) {
    return this.tournamentsService.startTournament(id);
  }
}