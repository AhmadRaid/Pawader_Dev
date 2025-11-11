// src/app/site/order/order.controller.ts

import { Controller, Post, Body, Param, Patch, BadRequestException, UseInterceptors, UploadedFiles } from '@nestjs/common';
import { OrderSiteService } from './order.service';
import { CreateOrderStep1Dto } from './dto/create-order-step1.dto';
import { UpdateOrderPaymentDto } from './dto/update-order-payment.dto';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import * as fs from 'fs'; // لاستخدام fs.unlinkSync لحذف الملفات المؤقتة

@Controller('orders') 
export class OrderSiteController {
  constructor(private readonly orderService: OrderSiteService) {}

  @Post()
  async createOrderStep1(@Body() dto: CreateOrderStep1Dto) {
    return this.orderService.createOrderStep1(dto);
  }

  /**
   * 💰 الخطوة 2: تحديث حالة الدفع
   * PATCH /orders/:orderId/pay
   */
  @Patch(':orderId/pay')
  async updateOrderStep2Payment(
    @Param('orderId') orderId: string,
    @Body() dto: UpdateOrderPaymentDto,
  ) {
    return this.orderService.updateOrderStep2Payment(orderId, dto);
  }

  /**
   * 📄 الخطوة 3: رفع المستندات وتحديث المرحلة
   * PATCH /orders/:orderId/documents
   */
  @Patch(':orderId/documents')
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'documents', maxCount: 10 }]),
  )
  async updateOrderStep3Documents(
    @Param('orderId') orderId: string,
    @UploadedFiles() files: { documents?: Express.Multer.File[] },
  ) {
    const documents = files.documents;
    
    if (!documents || documents.length === 0) {
      throw new BadRequestException('يجب رفع ملف مستند واحد على الأقل.');
    }

    // 1. تجهيز مسارات التخزين
    const documentsUrl: string[] = [];
    
    // **ملاحظة هامة**: في تطبيق إنتاج (Production)، يجب استبدال هذا المنطق
    // باستدعاء خدمة تخزين سحابية (S3, Cloud Storage).
    // هنا، نفترض أن الملفات ستبقى في مكانها المؤقت أو تم نقلها
    // وفي العادة، تقوم خدمة التخزين بإرجاع URL دائم.
    documents.forEach(file => {
        // مثال: URL دائم بعد الرفع
        const permanentUrl = `https://your-storage-bucket.com/${file.filename}`;
        documentsUrl.push(permanentUrl);
        
        // 🚨 يجب حذف الملف المؤقت الذي أنشأه Multer بعد الرفع الناجح
        // // try { fs.unlinkSync(file.path); } catch (e) { console.error('Failed to delete temp file:', e); } 
    });


    // 2. إرسال المسارات إلى الـ Service لتحديث قاعدة البيانات
    return this.orderService.updateOrderStep3Documents(orderId, documentsUrl);
  }
}