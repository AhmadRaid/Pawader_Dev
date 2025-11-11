import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type MessageDocument = Message & Document;

@Schema({ timestamps: true })
export class Message {
  // معرف المرسل (عادةً ObjectId من جدول المستخدمين)
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  sender: MongooseSchema.Types.ObjectId;

  // معرف المستقبل (عادةً ObjectId من جدول المستخدمين)
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  receiver: MongooseSchema.Types.ObjectId;

  // محتوى الرسالة
  @Prop({ required: true })
  content: string;

  // هل تم قراءة الرسالة؟
  @Prop({ default: false })
  isRead: boolean;
}

export const MessageSchema = SchemaFactory.createForClass(Message);