import { Role } from './role.type.js';

export type JwtPayload = {
  sub: string;
  email: string;
  role: Role;
};
