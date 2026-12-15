import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  CreateOrderData,
  CreateOrderInput,
  OrderEntity,
} from './entities/order.entity.js';
import { InsufficientStockError } from './errors/insufficient-stock.error.js';
import { OrderRepository } from './repositories/order.repository.js';

@Injectable()
export class OrdersService {
  constructor(private readonly orderRepository: OrderRepository) {}

  async create(data: CreateOrderInput, userId: string): Promise<OrderEntity> {
    if (!(await this.orderRepository.userExists(userId))) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    const orderData: CreateOrderData = {
      ...data,
      userId,
    };

    try {
      const order = await this.orderRepository.create(orderData);

      if (!order) {
        throw new NotFoundException(
          'Um ou mais produtos não foram encontrados.',
        );
      }

      return order;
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
