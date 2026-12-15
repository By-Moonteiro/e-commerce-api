import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { AuthService } from '../auth.service.js';
import { AuthRequest } from '../types/auth-request.type.js';
import { Role } from '../types/role.type.js';
import { AuthGuard } from './auth.guard.js';

describe('AuthGuard', () => {
  function setup() {
    const authService = {
      verifyAccessToken: vi.fn(),
    };

    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    };

    const guard = new AuthGuard(
      authService as unknown as AuthService,
      reflector as unknown as Reflector,
    );

    return { guard, authService, reflector };
  }

  it('deve permitir o acesso a rotas públicas', async () => {
    const { guard, authService, reflector } = setup();
    reflector.getAllAndOverride.mockReturnValue(true);

    const context = {
      getHandler: vi.fn(),
      getClass: vi.fn(),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(authService.verifyAccessToken).not.toHaveBeenCalled();
  });

  it('deve barrar o acesso quando o token não é informado', async () => {
    const { guard, authService } = setup();

    const context = {
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ headers: {} }),
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException('Token não informado.'),
    );

    expect(authService.verifyAccessToken).not.toHaveBeenCalled();
  });

  it('deve barrar o acesso quando o tipo do token é diferente de Bearer', async () => {
    const { guard, authService } = setup();

    const context = {
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          headers: { authorization: 'InvalidType token' },
        }),
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException('Token inválido.'),
    );

    expect(authService.verifyAccessToken).not.toHaveBeenCalled();
  });

  it('deve barrar o acesso quando o token é inválido', async () => {
    const { guard, authService } = setup();

    authService.verifyAccessToken.mockRejectedValue(
      new UnauthorizedException('Token inválido ou expirado.'),
    );

    const context = {
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          headers: { authorization: 'Bearer invalidToken' },
        }),
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException('Token inválido ou expirado.'),
    );

    expect(authService.verifyAccessToken).toHaveBeenCalledWith('invalidToken');
  });

  it('deve permitir o acesso quando o token é válido', async () => {
    const { guard, authService } = setup();

    const payload = { sub: 'user-123', role: Role.CUSTOMER };

    authService.verifyAccessToken.mockResolvedValue(payload);

    const request: AuthRequest = {
      headers: { authorization: 'Bearer validToken' },
    };

    const context = {
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(authService.verifyAccessToken).toHaveBeenCalledWith('validToken');
    expect(request.user).toEqual(payload);
  });
});
