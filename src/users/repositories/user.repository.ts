import {
  CreateUserData,
  UpdateUserData,
  UserCredentials,
  UserEntity,
} from '../entities/user.entity.js';

export abstract class UserRepository {
  abstract create(data: CreateUserData): Promise<UserEntity>;
  abstract findById(userId: string): Promise<UserEntity | null>;
  abstract findByEmail(email: string): Promise<UserEntity | null>;
  abstract findCredentialsByEmail(
    email: string,
  ): Promise<UserCredentials | null>;
  abstract update(userId: string, data: UpdateUserData): Promise<UserEntity>;
  abstract delete(userId: string): Promise<void>;
}
