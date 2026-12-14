import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../prisma/prisma.service.js';
import { InsufficientStockError } from './errors/insufficient-stock.error.js';
import { OrdersService } from './orders.service.js';
import { OrderRepository } from './repositories/order.repository.js';

describe('OrdersService', () => {
  it('deve responder com conflito quando o estoque acaba na criação', async () => {
    const repository = {
      userExists: vi.fn().mockResolvedValue(true),
      create: vi.fn().mockRejectedValue(new InsufficientStockError('Produto')),
    } as unknown as OrderRepository;

    const prisma = {
      product: {
        findMany: vi.fn().mockResolvedValue([{ id: 'p1', stock: 1 }]),
      },
    } as unknown as PrismaService;

    const service = new OrdersService(repository, prisma);

    await expect(
      service.create({ items: [{ productId: 'p1', quantity: 1 }] }, 'u1'),
    ).rejects.toThrow(ConflictException);

    expect(repository.create).toHaveBeenCalled();
  });
});
