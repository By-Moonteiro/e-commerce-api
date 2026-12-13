import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { Throttle, seconds } from '@nestjs/throttler';

import { AuthService } from './auth.service.js';
import { Public } from './decorators/public.decorator.js';
import { loginSchema, type LoginDTO } from './dto/login.schema.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @HttpCode(200)
  @ApiOperation({ security: [] })
  @Public()
  @Throttle({ default: { limit: 5, ttl: seconds(60) } })
  @Post('login')
  async login(
    @Body({ schema: loginSchema })
    data: LoginDTO,
  ) {
    return this.authService.login(data.email, data.password);
  }
}
