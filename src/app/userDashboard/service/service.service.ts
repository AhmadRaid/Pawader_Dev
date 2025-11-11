import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, ObjectId, Types } from 'mongoose';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { FindAllQuery } from 'src/interfaces/FindAllQuery';
import { Service } from 'src/schemas/service.schema';

@Injectable()
export class ServiceUserDashboardService {
  constructor(
    @InjectModel(Service.name) private serviceModel: Model<Service>,
  ) {}


  async create(
    // استخدم النوع الصحيح CreateServiceDto
    createServiceDto: CreateServiceDto, 
    image: Express.Multer.File,
  ): Promise<Service> {
    
    // إنشاء كائن بيانات جديد للنموذج
    const serviceData = {
      // 1. نسخ كل بيانات الـ DTO أولاً
      ...createServiceDto, 
      
      // 2. تحديث الحقول التي تحتاج إلى تحويل أو تعديل
      // ⚠️ يجب التأكد من أن Types.ObjectId موجود في استيرادات الملف.
      categoryId: new Types.ObjectId(createServiceDto.categoryId), 
      
      // 3. إضافة حقل الصورة الذي يأتي من Multer
      image: image ? image.path : createServiceDto.image || null,
      
      // إزالة حقول Mongoose الافتراضية التي قد تتسبب في مشاكل إذا كانت موجودة في الـ DTO
      // (مثل rate, countRate إذا كنت تتوقع أن يبدأوا من 0 وتأتي قيمهم كـ null/undefined)
    };

    // إنشاء المثيل باستخدام الكائن serviceData النهائي
    const createdService = new this.serviceModel(serviceData);

    return createdService.save();
  }

  async findAll({ limit, offset, search }: FindAllQuery): Promise<Service[]> {
    const query: any = {};

    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }

    let mongooseQuery = this.serviceModel.find(query).sort({ createdAt: -1 });

    // تطبيق التخطي (Offset)
    if (offset) {
      mongooseQuery = mongooseQuery.skip(offset);
    }

    // تطبيق التقييد (Limit)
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

  async update(id: string, data: UpdateServiceDto): Promise<Service> {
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
