import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { Role } from '../types/role.type.js';
import { RolesGuard } from './roles.guard.js';

function setup(required: Role[] | undefined, userRole: Role) {
  const reflector = {
    getAllAndOverride: vi.fn().mockReturnValue(required),
  } as unknown as Reflector;

  const context = {
    getHandler: vi.fn(),
    getClass: vi.fn(),
    switchToHttp: () => ({
      getRequest: () => ({ user: { role: userRole } }),
    }),
  } as unknown as ExecutionContext;

  return { guard: new RolesGuard(reflector), context };
}

describe('RolesGuard', () => {
  it('deve liberar rota sem papel exigido', () => {
    const { guard, context } = setup(undefined, Role.CUSTOMER);

    expect(guard.canActivate(context)).toBe(true);
  });

  it('deve liberar quem tem o papel exigido', () => {
    const { guard, context } = setup([Role.ADMIN], Role.ADMIN);

    expect(guard.canActivate(context)).toBe(true);
  });

  it('deve barrar que não tem o papel exigido', () => {
    const { guard, context } = setup([Role.ADMIN], Role.CUSTOMER);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
