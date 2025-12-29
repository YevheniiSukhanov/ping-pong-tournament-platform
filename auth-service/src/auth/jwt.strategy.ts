import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';
import 'dotenv/config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      // 1. Де шукати токен? В заголовку Authorization: Bearer ...
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      // 2. Чи ігнорувати прострочені токени? Ні, викидати помилку 401
      ignoreExpiration: false,
      // 3. Секретний ключ для розшифровки (має співпадати з тим, яким підписували)
      secretOrKey: process.env.JWT_SECRET || 'super_secret_key',
    });
  }

  // Цей метод спрацьовує, якщо токен валідний.
  // Те, що він повертає, NestJS автоматично запише в request.user
  async validate(payload: any) {
    return { userId: payload.sub, email: payload.email, role: payload.role };
  }
}