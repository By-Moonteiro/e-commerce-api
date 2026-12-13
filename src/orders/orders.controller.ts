import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtPayload } from '../auth/types/jwt-payload.type.js';
import { idSchema } from '../common/schemas/id.schema.js';
import {
  createOrderSchema,
  type CreateOrderDto,
} from './dto/create-order.dto.js';
import type { OrderEntity } from './entities/order.entity.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  create(
    @CurrentUser() user: JwtPayload,
    @Body({ schema: createOrderSchema }) data: CreateOrderDto,
  ): Promise<OrderEntity> {
    return this.ordersService.create(data, user.sub);
  }

  @Get()
  findAll(@CurrentUser() user: JwtPayload): Promise<OrderEntity[]> {
    return this.ordersService.findAll(user.sub);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: JwtPayload,
    @Param('id', { schema: idSchema }) id: string,
  ): Promise<OrderEntity> {
    return this.ordersService.findByIdOrFail(user.sub, id);
  }

  @Patch(':id/cancel')
  cancel(
    @CurrentUser() user: JwtPayload,
    @Param('id', { schema: idSchema }) id: string,
  ): Promise<OrderEntity> {
    return this.ordersService.cancel(user.sub, id);
  }
}
