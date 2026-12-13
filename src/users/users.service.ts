import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import * as argon2 from 'argon2';

import {
  CreateUserData,
  UpdateUserData,
  UserCredentials,
  UserEntity,
} from './entities/user.entity.js';
import { UserRepository } from './repositories/user.repository.js';

@Injectable()
export class UsersService {
  constructor(private readonly userRepository: UserRepository) {}

  async create(data: CreateUserData): Promise<UserEntity> {
    const exists = await this.userRepository.findByEmail(data.email);
    if (exists) {
      throw new ConflictException('E-mail já está em uso.');
    }

    const hashedPassword: string = await argon2.hash(data.password);
    return this.userRepository.create({ ...data, password: hashedPassword });
  }

  async findById(userId: string): Promise<UserEntity> {
    const user = await this.userRepository.findById(userId);
    if (!user) throw new NotFoundException('Usuário não encontrado.');
    return user;
  }

  async findCredentialsByEmail(email: string): Promise<UserCredentials | null> {
    return this.userRepository.findCredentialsByEmail(email);
  }

  async update(userId: string, data: UpdateUserData): Promise<UserEntity> {
    await this.findById(userId);
    const hashedData: UpdateUserData = {
      ...data,
      ...(data.password ? { password: await argon2.hash(data.password) } : {}),
    };
    return this.userRepository.update(userId, hashedData);
  }

  async remove(userId: string): Promise<void> {
    await this.findById(userId);
    await this.userRepository.delete(userId);
  }
}
