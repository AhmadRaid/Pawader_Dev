import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateServiceDto } from './dto/create-service.dto';
import { FindAllQuery } from 'src/interfaces/FindAllQuery';
import { Service } from 'src/schemas/service.schema';

@Injectable()
export class ServiceAdminService {
  constructor(
    @InjectModel(Service.name) private serviceModel: Model<Service>,
  ) {}


  async create(
    createServiceDto: CreateServiceDto, 
    image: Express.Multer.File,
  ): Promise<Service> {
    
    // تحويل categoryId إلى ObjectId وإضافة مسار الصورة
    const serviceData = {
      ...createServiceDto, 
      categoryId: new Types.ObjectId(createServiceDto.categoryId as any), 
      image: image ? image.path : createServiceDto.image || null,
    };

    const createdService = new this.serviceModel(serviceData);
    return createdService.save();
  }

  async findAll({ limit, offset, search }: FindAllQuery,lang:'ar'|'en'): Promise<Service[]> {
    const query: any = {};

    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      // تحديث البحث ليشمل حقلي title.en و title.ar
      query.$or = [
        { 'title.en': regex },
        { 'title.ar': regex },
      ];
    }

    let mongooseQuery = this.serviceModel.find(query).sort({ createdAt: -1 });

    if (offset) {
      mongooseQuery = mongooseQuery.skip(offset);
    }
    if (limit) {
      mongooseQuery = mongooseQuery.limit(limit);
    }

    return mongooseQuery.exec();
  }

  async findById(id: string): Promise<Service> {
    const service = await this.serviceModel.findById(id);
    if (!service) throw new NotFoundException('Service not found');
    return service;
  }

  async update(id: string, data: any): Promise<Service> {
    const service = await this.serviceModel.findByIdAndUpdate(id, data, {
      new: true,
    });
    if (!service) throw new NotFoundException('Service not found');
    return service;
  }

  async delete(id: string): Promise<Service> {
    const service = await this.serviceModel.findByIdAndDelete(id);
    if (!service) throw new NotFoundException('Service not found');
    return service;
  }

  async getServiceStats() {
    return this.serviceModel.aggregate([
      {
        $project: {
          title: 1, 
          rate: 1,
          rateCount: 1,
          countOrders: 1,
        },
      },
    ]);
  }
}