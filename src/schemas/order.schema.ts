import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

// واجهة لتحديد شكل عناصر الجدول الزمني
export interface OrderTimeline {
  step: string;         // اسم الخطوة (مثل: "استلام الطلب"، "إتمام الدفع")
  date?: Date;          // تاريخ حدوث الخطوة (اختياري، يتم إضافته عند التفعيل)
  notes?: string;       // ملاحظات إضافية 
  done: boolean;        // حالة الإنجاز (true/false)
}

// -----------------------------------------------------------------
// القالب الافتراضي للحالات الخمس (يتم تهيئته عند إنشاء الطلب)
// -----------------------------------------------------------------

/**
 * دالة مُنشئة (Builder) تقوم بإنشاء القالب الافتراضي لـ Timeline.
 * نستخدم دالة بدلًا من مصفوفة ثابتة لضمان أن كل طلب يحصل على نسخة جديدة وغير مشتركة.
 */
const createDefaultTimeline = (): OrderTimeline[] => [
  { step: 'استلام الطلب الأولي', done: true, date: new Date(), notes: 'تم تسجيل الطلب وتعيين الموظف المسؤول.' },
  { step: 'مراجعة وتأكيد البيانات', done: false, date: undefined, notes: 'في انتظار مراجعة الموظف.' },
  { step: 'إتمام الدفع وتأكيد الحجز', done: false, date: undefined, notes: 'في انتظار إتمام العميل لخطوة الدفع.' },
  { step: 'تقديم المستندات المطلوبة', done: false, date: undefined, notes: 'في انتظار رفع العميل للمستندات.' },
  { step: 'إنهاء المعاملة وإصدار النتائج', done: false, date: undefined, notes: 'في انتظار إصدار النتائج النهائية.' },
];


@Schema({ timestamps: true })
export class Order extends Document {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Service', required: true })
  service: Types.ObjectId;

  @Prop({ required: true })
  price: number;

  // حالة معالجة الطلب (من وجهة نظر الإدارة)
  @Prop({ required: true, enum: ['pending', 'In_progress', 'Awaiting_Approval', 'completed'], default: 'pending' })
  status: string;

  // تتبع مرحلة العميل (للتسجيل الأولي)
  @Prop({ 
    required: true, 
    enum: ['step1_review', 'step2_payment', 'step3_documents', 'complete'], 
    default: 'step1_review' 
  })
  clientStage: string;

  // حقل لتخزين الجدول الزمني (سجل الأحداث)
  // تم تعيين قيمة افتراضية باستخدام الدالة المُنشئة
  @Prop({ type: [Object], default: createDefaultTimeline }) 
  timeline: OrderTimeline[];

  @Prop({ default: Date.now })
  orderDate: Date;

  @Prop({ type: [String], default: [] })
  documentsUrl: string[]

  @Prop()
  notes: string;
}

export const OrderSchema = SchemaFactory.createForClass(Order);