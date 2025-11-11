// src/app/site/order/order.service.ts

import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Order, OrderTimeline } from 'src/schemas/order.schema'; 
import { Service } from 'src/schemas/service.schema';
import { CreateOrderStep1Dto } from './dto/create-order-step1.dto';
import { UpdateOrderPaymentDto } from './dto/update-order-payment.dto';
import { ActivityLogService } from '../activity-log/activity-log.service'; // المسار الصحيح

@Injectable()
export class OrderSiteService {
    // تحديد الخطوات الرئيسية في الـ timeline لتسهيل التحديث
    private readonly TIMELINE_STEPS = {
        STEP_PAYMENT: 'إتمام الدفع وتأكيد الحجز',
        STEP_DOCUMENTS: 'تقديم المستندات المطلوبة',
    };

    constructor(
        @InjectModel(Order.name) private orderModel: Model<Order>,
        @InjectModel(Service.name) private serviceModel: Model<Service>,
        private readonly activityLogService: ActivityLogService, // ✅ حقن خدمة سجل الأنشطة
    ) {}

    // -----------------------------------------------------------
    // 📝 الخطوة 1: إنشاء طلب جديد
    // -----------------------------------------------------------
    async createOrderStep1(dto: CreateOrderStep1Dto): Promise<Order> {
        const service = await this.serviceModel.findById(dto.serviceId).exec();
        if (!service) {
            throw new NotFoundException('الخدمة المطلوبة غير متوفرة.');
        }

        // ملاحظة: الـ timeline سيتم تهيئته تلقائياً بواسطة الدالة الافتراضية في الـ Schema
        const newOrder = await this.orderModel.create({
            user: new Types.ObjectId(dto.userId as any),
            service: new Types.ObjectId(dto.serviceId as any),
            price: service.price,
            notes: dto.notes,
            status: 'pending',
            clientStage: 'step1_review',
        });
        
        // تسجيل النشاط
        await this.activityLogService.logActivity(
            newOrder.user,
            `تم إنشاء طلب جديد للخدمة: ${service.title}.`,
            { orderId: newOrder._id, status: newOrder.status },
        );

        return newOrder;
    }

    // -----------------------------------------------------------
    // 💰 الخطوة 2: إتمام الدفع وتحديث المرحلة
    // -----------------------------------------------------------
    async updateOrderStep2Payment(orderId: string, dto: UpdateOrderPaymentDto): Promise<Order> {
        const order = await this.orderModel.findById(orderId).exec();
        if (!order) throw new NotFoundException('الطلب غير موجود.');
        if (order.clientStage !== 'step1_review') {
            throw new BadRequestException('لا يمكن إتمام الدفع، الطلب ليس في مرحلة المراجعة الأولية.');
        }

        const newStatus = 'step2_payment';

        // 1. تحديث العنصر المناسب في مصفوفة timeline
        const updatedTimeline = order.timeline.map(item => {
            if (item.step === this.TIMELINE_STEPS.STEP_PAYMENT) {
                return { 
                    ...item, 
                    done: true, 
                    date: new Date(), 
                    notes: `تم استلام دفعة بقيمة ${dto.paidAmount} عن طريق ${dto.paymentMethod}.` 
                };
            }
            return item;
        });

        // 2. تحديث الطلب وحفظ الجدول الزمني الجديد
        const updatedOrder = await this.orderModel.findByIdAndUpdate(
            orderId,
            {
                $set: {
                    clientStage: newStatus,
                    timeline: updatedTimeline, // حفظ الـ timeline المُحدث
                },
            },
            { new: true },
        ).exec(); 

        if (!updatedOrder) throw new NotFoundException('فشل تحديث الطلب بعد الدفع.');

        // تسجيل النشاط
        await this.activityLogService.logActivity(
            updatedOrder.user,
            `تم تأكيد دفعة الطلب رقم ${orderId}.`,
            { orderId: updatedOrder._id, stage: newStatus },
        );
        
        return updatedOrder;
    }

    // -----------------------------------------------------------
    // 📄 الخطوة 3: رفع المستندات وتحديث المرحلة
    // -----------------------------------------------------------
    async updateOrderStep3Documents(orderId: string, documentsUrl: string[]): Promise<Order> {
        const order = await this.orderModel.findById(orderId).exec();
        if (!order) throw new NotFoundException('الطلب غير موجود.');
        if (order.clientStage !== 'step2_payment') {
            throw new BadRequestException('لا يمكن رفع المستندات، الطلب ليس في مرحلة الدفع المؤكدة.');
        }

        const newStage = 'step3_documents';
        
        // 1. تحديث العنصر المناسب في مصفوفة timeline
        const updatedTimeline = order.timeline.map(item => {
            if (item.step === this.TIMELINE_STEPS.STEP_DOCUMENTS) {
                return { 
                    ...item, 
                    done: true, 
                    date: new Date(), 
                    notes: `تم رفع ${documentsUrl.length} مستند بنجاح. تبدأ مرحلة المعالجة.`
                };
            }
            return item;
        });

        // 2. تحديث الطلب وحفظ الجدول الزمني الجديد
        const updatedOrder = await this.orderModel.findByIdAndUpdate(
            orderId,
            {
                $set: {
                    clientStage: newStage,
                    status: 'In_progress', // ✅ تحويل حالة الإدارة للبدء بالمعالجة
                    documentsUrl: documentsUrl,
                    timeline: updatedTimeline, // حفظ الـ timeline المُحدث
                },
            },
            { new: true },
        ).exec();
        
        if (!updatedOrder) throw new NotFoundException('فشل تحديث الطلب بعد رفع المستندات.');
        
        // تسجيل النشاط
        await this.activityLogService.logActivity(
            updatedOrder.user,
            `تم رفع مستندات الطلب رقم ${orderId}.`,
            { orderId: updatedOrder._id, count: documentsUrl.length },
        );

        return updatedOrder;
    }
}