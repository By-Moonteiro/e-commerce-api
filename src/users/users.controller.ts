import { Body, Controller, Delete, Get, Post, Put } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';

import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Public } from '../auth/decorators/public.decorator.js';
import type { JwtPayload } from '../auth/types/jwt-payload.type.js';
import {
  type CreateUserDTO,
  type UpdateUserDTO,
  createUserSchema,
  updateUserSchema,
} from './dto/user.schema.js';
import { UserEntity } from './entities/user.entity.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ security: [] })
  @Public()
  @Post()
  create(
    @Body({ schema: createUserSchema }) data: CreateUserDTO,
  ): Promise<UserEntity> {
    return this.usersService.create(data);
  }

  @Get('me')
  findMe(@CurrentUser() user: JwtPayload): Promise<UserEntity> {
    return this.usersService.findById(user.sub);
  }

  @Put('me')
  update(
    @CurrentUser() user: JwtPayload,
    @Body({ schema: updateUserSchema }) data: UpdateUserDTO,
  ): Promise<UserEntity> {
    return this.usersService.update(user.sub, data);
  }

  @Delete('me')
  remove(@CurrentUser() user: JwtPayload): Promise<void> {
    return this.usersService.remove(user.sub);
  }
}
