import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Request, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UpdateUserDto } from './dto/update-user.dto';
import { ApiKeyGuard } from '../auth/api-key.guard';

@Controller('users')
export class UsersController {
  constructor(private prisma: PrismaService) {}

  // 1. Отримати свій профіль
  @UseGuards(JwtAuthGuard)
  @Get('profile')
  async getProfile(@Request() req) {
    const user = await this.prisma.user.findUnique({ where: { id: req.user.userId } });
    const { password, ...result } = user;
    return result;
  }

  // 2. Оновити СВІЙ профіль
  @UseGuards(JwtAuthGuard)
  @Patch('profile')
  async updateProfile(@Request() req, @Body() dto: UpdateUserDto) {
    const user = await this.prisma.user.update({
      where: { id: req.user.userId },
      data: { ...dto },
    });
    const { password, ...result } = user;
    return result;
  }

  // 3. Отримати всіх користувачів (Тільки ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Get()
  async findAll() {
    return this.prisma.user.findMany({
      select: { // Не показуємо паролі
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
      }
    });
  }

  // 4. Видалити користувача (Тільки ADMIN)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Delete(':id')
  async deleteUser(@Param('id') id: string) {
    return this.prisma.user.delete({
      where: { id: +id }
    });
  }

  // 5. BULK GET (Для Gateway)
  @UseGuards(ApiKeyGuard)
  @Post('bulk')
  async getUsersByIds(@Body('ids') ids: number[]) {
    const users = await this.prisma.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, firstName: true, lastName: true, avatarUrl: true },
    });
    return users;
  }
}