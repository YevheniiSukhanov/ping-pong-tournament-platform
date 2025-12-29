import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 1. Читаємо ролі, які вимагає метод (через декоратор @Roles)
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Якщо метод не має обмежень по ролях — пускаємо всіх
    if (!requiredRoles) {
      return true;
    }

    // 2. Отримуємо користувача з запиту (він там з'явився завдяки JwtStrategy)
    const { user } = context.switchToHttp().getRequest();

    // 3. Якщо це ADMIN — пускаємо завжди (як ти просив "усі повноваження")
    if (user.role === 'ADMIN') {
      return true;
    }

    // 4. Перевіряємо, чи є роль користувача в списку дозволених
    return requiredRoles.includes(user.role);
  }
}