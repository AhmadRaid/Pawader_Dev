import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { FindAllQuery } from 'src/interfaces/FindAllQuery';
import { Category, CategoryDocument } from 'src/schemas/category.schema';

@Injectable()
export class CategorySiteService {
  constructor(
    @InjectModel(Category.name) private categoryModel: Model<CategoryDocument>,
  ) {}

  async findAll(
    selectFields?: string,
    categoryId?: string,
    lang: string = 'ar', // 🆕 استقبال اللغة
  ): Promise<any[]> {
    const fallbackLang = 'en'; // اللغة الاحتياطية
    const langKey = lang === 'en' ? 'en' : 'ar'; 

    const matchQuery: any = {
        // يمكنك هنا إضافة شروط تصفية خاصة بالموقع (مثل: isVisible: true)
    };

    if (categoryId) {
      // ⚠️ ملاحظة: إذا كان categoryId هنا يشير إلى حقل داخل وثيقة الفئة نفسها، فيجب تعديله
      // إذا كان القصد هو sub-categories، يجب تغيير المنطق ليتناسب مع نموذجك.
      matchQuery.categoryId = categoryId;
    }

    const aggregationPipeline: any[] = [
        // 1. مرحلة التصفية
        { $match: matchQuery },

        // 2. مرحلة الإسقاط (Projection) لترجمة الحقول
        {
            $project: {
                _id: 1,
                // عرض الاسم باللغة المطلوبة، أو الرجوع إلى اللغة الاحتياطية
                name: {
                    $ifNull: [`$name.${langKey}`, `$name.${fallbackLang}`],
                },
                // عرض الوصف (بافتراض أنه متعدد اللغات)
                description: {
                    $ifNull: [`$description.${langKey}`, `$description.${fallbackLang}`],
                },
                slug: 1,
                icon: 1, // أو أي حقول أخرى تحتاجها (imageMainCategory, إلخ)
            },
        },
        
        // 3. الترتيب (باستخدام الاسم المترجم الآن)
        { $sort: { name: 1 } },
    ];
    
    // ⚠️ يتم تجاهل selectFields هنا لأننا نستخدم Aggregation Pipeline لـ Projection
    // إذا كنت تحتاج إلى استثناء بعض الحقول، يجب تعديل $project أعلاه.

    return this.categoryModel.aggregate(aggregationPipeline).exec();
  }

  async findById(id: string): Promise<Category> {
    const category = await this.categoryModel.findById(id).exec();
    if (!category) {
      throw new NotFoundException(`الفئة ذات المعرف ${id} غير موجودة.`);
    }
    return category;
  }

  async findBySlug(slug: string): Promise<Category> {
    const category = await this.categoryModel.findOne({ slug }).exec();
    if (!category) {
      throw new NotFoundException(`الفئة ذات الرابط ${slug} غير موجودة.`);
    }
    return category;
  }
}