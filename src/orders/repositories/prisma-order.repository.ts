import { Injectable } from '@nestjs/common';
import { Prisma, Product } from '@prisma/client';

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

// Produto já carregado do banco + quantidade pedida
type OrderLine = {
  product: Product;
  quantity: number;
};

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
      const lines = await this.resolveLines({ tx, items: data.items });

      if (!lines) {
        return null;
      }

      for (const line of lines) {
        await this.decrementStock({ tx, line });
      }

      return tx.order.create({
        data: {
          userId: data.userId,
          total: this.calculateTotal(lines),
          items: { createMany: { data: this.toItemsData(lines) } },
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

  // Busca os produtos do pedido (preço atual) e casa cada um com sua quantidade.
  // Retorna null se algum não existir, antes de qualquer escrita no banco.
  private async resolveLines(params: {
    tx: Prisma.TransactionClient;
    items: CreateOrderData['items'];
  }): Promise<OrderLine[] | null> {
    const { tx, items } = params;

    const products = await tx.product.findMany({
      where: { id: { in: items.map((item) => item.productId) } },
    });

    const productsById = new Map(
      products.map((product) => [product.id, product]),
    );

    const lines: OrderLine[] = [];

    for (const item of items) {
      const product = productsById.get(item.productId);

      if (!product) {
        return null;
      }

      lines.push({ product, quantity: item.quantity });
    }

    return lines;
  }

  // Update condicional e atômico: só baixa se ainda houver estoque.
  // É isso que protege contra pedidos paralelos disputando o mesmo produto.
  // Usa SEMPRE o tx recebido: se usasse this.prisma, sairia da transação.
  private async decrementStock(params: {
    tx: Prisma.TransactionClient;
    line: OrderLine;
  }): Promise<void> {
    const { tx, line } = params;

    const { count } = await tx.product.updateMany({
      where: { id: line.product.id, stock: { gte: line.quantity } },
      data: { stock: { decrement: line.quantity } },
    });

    if (count === 0) {
      // O throw faz o rollback de todos os decrementos anteriores
      throw new InsufficientStockError(line.product.name);
    }
  }

  private calculateTotal(lines: OrderLine[]): Prisma.Decimal {
    return lines.reduce(
      (sum, { product, quantity }) => sum.plus(product.price.mul(quantity)),
      new Prisma.Decimal(0),
    );
  }

  // Grava o preço unitário da compra (não muda se o produto mudar de preço depois)
  private toItemsData(lines: OrderLine[]): Array<{
    productId: string;
    quantity: number;
    unitPrice: Prisma.Decimal;
  }> {
    return lines.map(({ product, quantity }) => ({
      productId: product.id,
      quantity,
      unitPrice: product.price,
    }));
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
