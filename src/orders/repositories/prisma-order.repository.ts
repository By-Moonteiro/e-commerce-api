import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateOrderData, OrderEntity } from '../entities/order.entity.js';
import { InsufficientStockError } from '../errors/insufficient-stock.error.js';
import { OrderRepository } from './order.repository.js';

const orderInclude = {
  items: {
    include: {
      product: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.OrderInclude;

@Injectable()
export class PrismaOrderRepository extends OrderRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async userExists(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    return user !== null;
  }

  // Retorna null quando algum produto do pedido não existe
  async create(data: CreateOrderData): Promise<OrderEntity | null> {
    const order = await this.prisma.$transaction(async (tx) => {
      // Busca os produtos para calcular o total e garantir os preços atuais
      const products = await tx.product.findMany({
        where: { id: { in: data.items.map((item) => item.productId) } },
      });

      const productsById = new Map(
        products.map((product) => [product.id, product]),
      );

      // Passo 1: garante que todos os produtos existem ANTES de mexer no estoque.
      // Se algum não existir, sai com null sem ter alterado nada no banco.
      const lines: Array<{
        product: (typeof products)[number];
        quantity: number;
      }> = [];

      for (const item of data.items) {
        const product = productsById.get(item.productId);

        if (!product) {
          return null;
        }

        lines.push({ product, quantity: item.quantity });
      }

      // Passo 2: baixa o estoque e monta os itens do pedido
      const itemsData: Array<{
        productId: string;
        quantity: number;
        unitPrice: Prisma.Decimal;
      }> = [];
      let total = new Prisma.Decimal(0);

      for (const { product, quantity } of lines) {
        // Update condicional e atômico: só baixa se ainda houver estoque.
        // Protege contra pedidos paralelos disputando o mesmo produto.
        const { count } = await tx.product.updateMany({
          where: { id: product.id, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });

        if (count === 0) {
          // O throw faz o rollback de todos os decrementos anteriores
          throw new InsufficientStockError(product.name);
        }

        total = total.plus(product.price.mul(quantity));
        itemsData.push({
          productId: product.id,
          quantity,
          unitPrice: product.price,
        });
      }

      return tx.order.create({
        data: {
          userId: data.userId,
          total,
          items: { createMany: { data: itemsData } },
        },
        include: orderInclude,
      });
    });

    return order ? this.toEntity(order) : null;
  }

  async findAll(userId: string): Promise<OrderEntity[]> {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
    });
    return orders.map((order) => this.toEntity(order));
  }

  async findById(userId: string, id: string): Promise<OrderEntity | null> {
    const order = await this.prisma.order.findFirst({
      where: { userId, id },
      include: orderInclude,
    });
    return order ? this.toEntity(order) : null;
  }

  async cancel(userId: string, id: string): Promise<OrderEntity | null> {
    const order = await this.prisma.$transaction(async (tx) => {
      const result = await tx.order.updateMany({
        where: { id, userId, status: 'PENDING' },
        data: { status: 'CANCELED' },
      });

      if (result.count === 0) {
        return null;
      }

      const orderWithItems = await tx.order.findFirst({
        where: { id, userId },
        include: orderInclude,
      });

      if (!orderWithItems) {
        throw new Error('Pedido não encontrado após atualização.');
      }

      // Devolve os itens ao estoque ao cancelar
      for (const item of orderWithItems.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      return orderWithItems;
    });

    return order ? this.toEntity(order) : null;
  }

  private toEntity(
    order: Prisma.OrderGetPayload<{ include: typeof orderInclude }>,
  ): OrderEntity {
    return {
      ...order,
      status: order.status,
      total: order.total.toFixed(2),
      items: order.items.map((item) => ({
        ...item,
        unitPrice: item.unitPrice.toFixed(2),
      })),
    };
  }
}
