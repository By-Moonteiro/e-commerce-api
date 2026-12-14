import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import {
  CreateOrderData,
  CreateOrderInput,
  OrderEntity,
} from './entities/order.entity.js';
import { InsufficientStockError } from './errors/insufficient-stock.error.js';
import { OrderRepository } from './repositories/order.repository.js';

@Injectable()
export class OrdersService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly prisma: PrismaService, // Para consultar produtos e validar estoques na regra de negócio
  ) {}

  async create(data: CreateOrderInput, userId: string): Promise<OrderEntity> {
    if (!(await this.orderRepository.userExists(userId))) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    // 2. Valida se os produtos existem e se há estoque suficiente
    const productIds = data.items.map((item) => item.productId);

    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    const productsMap = new Map(products.map((p) => [p.id, p]));

    for (const item of data.items) {
      const product = productsMap.get(item.productId);
      if (!product) {
        throw new NotFoundException(
          `Produto ${item.productId} não encontrado.`,
        );
      }
      if (product.stock < item.quantity) {
        throw new ConflictException(
          `Estoque insuficiente para o produto "${product.name}".`,
        );
      }
    }

    const orderData: CreateOrderData = {
      ...data,
      userId,
    };

    try {
      return await this.orderRepository.create(orderData);
    } catch (error) {
      if (error instanceof InsufficientStockError) {
        throw new ConflictException(error.message);
      }
      throw error;
    }
  }

  findAll(userId: string): Promise<OrderEntity[]> {
    return this.orderRepository.findAll(userId);
  }

  async findByIdOrFail(userId: string, id: string): Promise<OrderEntity> {
    const order = await this.orderRepository.findById(userId, id);
    if (!order) {
      throw new NotFoundException('Pedido não encontrado.');
    }
    return order;
  }

  async cancel(userId: string, id: string): Promise<OrderEntity> {
    const order = await this.findByIdOrFail(userId, id);

    if (order.status !== 'PENDING') {
      throw new ConflictException(
        'Apenas pedidos pendentes podem ser cancelados.',
      );
    }
    const canceledOrder = await this.orderRepository.cancel(userId, id);

    if (!canceledOrder) {
      throw new ConflictException(
        'Pedido não encontrado ou não pertence ao usuário.',
      );
    }

    return canceledOrder;
  }
}
