import { Controller, Get, Query } from '@nestjs/common';
import { ServiceSiteService } from './service.service';
import { FindAllQuery } from 'src/interfaces/FindAllQuery';

// 🆕 تعريف واجهة موسعة (إذا لم تكن FindAllQuery تتضمن lang)
interface MultilingualFindAllQuery extends FindAllQuery {
    lang?: string;
}

@Controller('services') 
export class ServiceSiteController {
  constructor(private readonly serviceService: ServiceSiteService) {}

  @Get()
  async findAll(
    @Query('field') selectFields: string,
    @Query('limit') limit: string,
    @Query('offset') offset: string,
    @Query('categoryId') categoryId: string, 
    @Query('search') search: string, 
    @Query('lang') lang: string = 'ar', // 🆕 استلام اللغة المطلوبة، الافتراضي هو العربية
  ) {
    const queryParams: MultilingualFindAllQuery = { // استخدام الواجهة الموسعة
      limit: limit ? parseInt(limit, 10) : 3,
      offset: offset ? parseInt(offset, 10) : 0,
      lang: lang, // تمرير اللغة
    };
    
    // تمرير جميع المعلمات، بما في ذلك اللغة، إلى طبقة Service
    return this.serviceService.findAll(queryParams, selectFields, categoryId, search);
  }

  // ... (يمكنك إضافة الدوال الأخرى مثل findById هنا)
}