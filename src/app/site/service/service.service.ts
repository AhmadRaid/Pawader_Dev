import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

// افتراض وجود الواجهات والـ Schemas
interface FindAllQuery { limit: number; offset: number; lang?: string; }
class Service { /* ... */ } 
class User { /* ... */ } 

@Injectable()
export class ServiceSiteService {
  constructor(
    @InjectModel('Service') private serviceModel: Model<Service>,
    @InjectModel('User') private userModel: Model<User>,
  ) {}

  async findAll(
    { limit, offset, lang = 'ar' }: FindAllQuery,
    selectFields: string,
    categoryId?: string, 
    search?: string, 
  ) {
    const MOST_REQUESTED_THRESHOLD = 50;
    const fallbackLang = 'en';
    const langKey = lang === 'en' ? 'en' : 'ar'; 

    // 1. إعداد مرحلة التصفية (Match Stage) - يبقى كما هو
    const serviceMatchStage: any = {};
    if (categoryId) {
      try { serviceMatchStage.categoryId = new Types.ObjectId(categoryId); } catch (error) {}
    }
    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      serviceMatchStage.$or = [ { 'title.en': regex }, { 'title.ar': regex } ];
    }
    
    // 2. تحديد منطق الترجمة للحقول متعددة اللغات
    const translatedMultilingualFields = {
        title: { $ifNull: [`$title.${langKey}`, `$title.${fallbackLang}`] },
        description: { $ifNull: [`$description.${langKey}`, `$description.${fallbackLang}`] },
        period: { $ifNull: [`$period.${langKey}`, `$period.${fallbackLang}`] },
        time: { $ifNull: [`$time.${langKey}`, `$time.${fallbackLang}`] },
    };

    const defaultProjectionFields = ['_id', 'price', 'categoryId', 'GeneralRate', 'countOrders', 'image', 'vedio', 'featureServices', 'filesNeeded', 'stepGetService'];
    
    // 🆕 بناء حقول الإسقاط النهائية (finalProjection)
    let finalProjection: any = { _id: 1 }; // دائمًا نضمّن _id

    if (selectFields) {
        const requestedFields = selectFields.split(',').map(field => field.trim());
        
        requestedFields.forEach(field => {
            if (translatedMultilingualFields[field]) {
                // 🆕 إذا كان حقلاً يحتاج لترجمة، استخدم منطق $ifNull مباشرة
                finalProjection[field] = translatedMultilingualFields[field];
            } else {
                // للحقول العادية (أحادية القيمة)
                finalProjection[field] = 1;
            }
        });
        
    } else {
        // إذا لم يتم تحديد حقول (الوضع الافتراضي): نستخدم كل الحقول المترجمة والافتراضية
        finalProjection = {
            ...finalProjection,
            ...translatedMultilingualFields,
            ...defaultProjectionFields.reduce((acc, field) => ({ ...acc, [field]: 1 }), {}),
        };
    }
    
    // 3. الـ Pipeline لجلب الخدمات المفلتَرة
    const aggregationPipeline: any[] = [
      ...(Object.keys(serviceMatchStage).length > 0 ? [{ $match: serviceMatchStage }] : []),
      { $sort: { createdAt: -1 } }, 
      { $skip: offset }, 
      { $limit: limit }, 
      
      { $lookup: { from: 'categories', localField: 'categoryId', foreignField: '_id', as: 'category' } },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      
      {
        $addFields: {
          isMostRequested: { $cond: { if: { $gte: ['$countOrders', MOST_REQUESTED_THRESHOLD] }, then: true, else: false } },
          // ترجمة اسم الفئة
          'category.name': { $ifNull: [`$category.name.${langKey}`, `$category.name.${fallbackLang}`] },
        },
      },
      
      {
        $project: {
          ...finalProjection, // 🆕 يتم الآن ترجمة الحقول المطلوبة (مثل title, description) هنا

          // يجب إضافتها بشكل صريح في $project إذا كانت مطلوبة في الإخراج النهائي
          isMostRequested: 1, 
          
          // إضافة حقل category إذا تم طلبه أو في الوضع الافتراضي
          ...(finalProjection.category || finalProjection.categoryId) && {
            category: {
              _id: '$category._id',
              name: '$category.name', // الاسم المترجم من $addFields
              icon: '$category.icon',
            },
          },

          // 🆕 التعامل مع المصفوفات متعددة اللغات (فقط إذا تم طلبها)
          ...(finalProjection.featureServices && {
            featureServices: { $map: { input: '$featureServices', as: 'item', in: { $ifNull: [`$$item.${langKey}`, `$$item.${fallbackLang}`] } } }
          }),
          ...(finalProjection.filesNeeded && {
            filesNeeded: { $map: { input: '$filesNeeded', as: 'item', in: { $ifNull: [`$$item.${langKey}`, `$$item.${fallbackLang}`] } } }
          }),
          ...(finalProjection.stepGetService && {
            stepGetService: { $map: { input: '$stepGetService', as: 'item', in: { $ifNull: [`$$item.${langKey}`, `$$item.${fallbackLang}`] } } }
          }),
        },
      },
    ];

    // ... (باقي كود الدالة findAll: categoriesStatsPipeline و Promise.all)
    const categoriesStatsPipeline: any[] = [
      { $lookup: { from: 'categories', localField: 'categoryId', foreignField: '_id', as: 'categoryInfo' } },
      { $unwind: '$categoryInfo' },
      { 
        $group: { 
          _id: '$categoryInfo._id',
          name: { $first: { $ifNull: [`$categoryInfo.name.${langKey}`, `$categoryInfo.name.${fallbackLang}`] } },
          count: { $sum: 1 }
        } 
      },
      { $project: { _id: 0, id: '$_id', name: 1, count: 1 } }
    ];

    const [paginatedServices, totalUsers, categoriesStatistics] = await Promise.all([
      this.serviceModel.aggregate(aggregationPipeline).exec(),
      this.userModel.countDocuments({}).exec(), 
      this.serviceModel.aggregate(categoriesStatsPipeline).exec(),
    ]);

    const totalFilteredServices = await this.serviceModel.countDocuments(serviceMatchStage).exec();

    return {
      totalFilteredServices: totalFilteredServices,
      totalUsers: 850,
      averageRate: 4.5,
      categoriesCount: categoriesStatistics,
      data: paginatedServices,
    };
  }
}