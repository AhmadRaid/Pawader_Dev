import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Order } from 'src/schemas/order.schema';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { ActivityLogService } from 'src/app/site/activity-log/activity-log.service';

@Injectable()
export class OrderAdminService {
  constructor(
    @InjectModel(Order.name) private orderModel: Model<Order>,
    private readonly activityLogService: ActivityLogService,
  ) {}

  async create(data: CreateOrderDto): Promise<Order> {
    return this.orderModel.create(data);
  }

  async findAll(): Promise<Order[]> {
    return this.orderModel.find().exec();
  }

  async findById(id: string): Promise<Order> {
    const order = await this.orderModel
      .findById(id)
      .populate('user')
      .populate('service');
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async update(id: string, data: UpdateOrderDto): Promise<Order> {
    const order = await this.orderModel.findByIdAndUpdate(id, data, {
      new: true,
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async delete(id: string): Promise<Order> {
    const order = await this.orderModel.findByIdAndDelete(id);
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async getOrderStats() {
    return this.orderModel.aggregate([
      {
        $group: {
          _id: '$service',
          totalOrders: { $sum: 1 },
        },
      },
    ]);
  }

}
