import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import 'dotenv/config';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key']; // Читаємо заголовок

    if (apiKey !== process.env.INTERNAL_API_KEY) {
      throw new UnauthorizedException('Invalid internal API key');
    }

    return true;
  }
}