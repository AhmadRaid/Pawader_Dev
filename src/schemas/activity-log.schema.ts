// schemas/activity-log.schema.ts

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class ActivityLog extends Document {
  // معرف المستخدم الذي قام بالحدث أو تأثر به
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId;

  // وصف موجز للنشاط (مثال: 'تم تحديث حالة الطلب #123')
  @Prop({ required: true })
  description: string;

}

export const ActivityLogSchema = SchemaFactory.createForClass(ActivityLog);