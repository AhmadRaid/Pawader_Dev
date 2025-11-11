import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseInterceptors,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { OrderUserDashboardService } from './order.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { generateUploadConfig } from 'src/config/upload.file.config';

@Controller('userDashboard/orders')
export class OrderUserDashboardController {
  constructor(private readonly orderService: OrderUserDashboardService) {}

  @Post()
  create(@Body() body: CreateOrderDto) {
    return this.orderService.create(body);
  }

  @Get()
  findAll() {
    return this.orderService.findAll();
  }

  @Get('stats')
  getOrderStats() {
    return this.orderService.getOrderStats();
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.orderService.findById(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: UpdateOrderDto) {
    return this.orderService.update(id, body);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.orderService.delete(id);
  }
}
