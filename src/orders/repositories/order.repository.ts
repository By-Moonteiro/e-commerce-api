import { CreateOrderData, OrderEntity } from '../entities/order.entity.js';

export abstract class OrderRepository {
  abstract create(data: CreateOrderData): Promise<OrderEntity | null>;
  abstract findAll(userId: string): Promise<OrderEntity[]>;
  abstract findById(userId: string, id: string): Promise<OrderEntity | null>;
  abstract cancel(userId: string, id: string): Promise<OrderEntity | null>;
  abstract userExists(userId: string): Promise<boolean>;
}
