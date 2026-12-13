import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service.js';
import {
  CreateUserData,
  UpdateUserData,
  UserCredentials,
  UserEntity,
} from '../entities/user.entity.js';
import { UserRepository } from './user.repository.js';

const publicUser = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateUserData): Promise<UserEntity> {
    return await this.prisma.user.create({
      data,
      select: publicUser,
    });
  }

  async findById(userId: string): Promise<UserEntity | null> {
    return await this.prisma.user.findUnique({
      where: { id: userId },
      select: publicUser,
    });
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    return await this.prisma.user.findUnique({
      where: { email },
      select: publicUser,
    });
  }

  async findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    return await this.prisma.user.findUnique({
      where: { email },
    });
  }

  async update(userId: string, data: UpdateUserData): Promise<UserEntity> {
    return await this.prisma.user.update({
      where: { id: userId },
      data,
      select: publicUser,
    });
  }

  async delete(userId: string): Promise<void> {
    await this.prisma.user.delete({
      where: { id: userId },
    });
  }
}
