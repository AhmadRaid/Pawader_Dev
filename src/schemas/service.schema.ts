import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';


const MultilingualSchema = {
  en: { type: String, required: true },
  ar: { type: String, required: true },
};

const MultilingualArraySchema = {
  required:true,
  type: [MultilingualSchema],
  default: [],
};

@Schema({ timestamps: true })
export class Service {

  @Prop({ type: MultilingualSchema, required: true }) 
  title: { en: string; ar: string };

  @Prop({ type: MultilingualSchema, required: true }) 
  description: { en: string; ar: string };

  @Prop({ required: true, type: String })
  ministry: string;

  @Prop({
    required: true,
    type: Types.ObjectId,
    ref: 'Category',
  })
  categoryId: Types.ObjectId;

  @Prop({ type: Number, default: 0 })
  GeneralRate: number;

  @Prop({ type: Number, default: 0 })
  rate: number;

  @Prop({ type: Number, default: 0 })
  countRate: number;

  @Prop({ type: Number, required: true })
  loyaltyPoints: number;

  @Prop({ type: Number, default: 0 })
  countUsers: number;

  @Prop({ required: true, type: Number })
  price: number;

  @Prop({ type: MultilingualSchema, required: true })
  period: { en: string; ar: string };

  @Prop({ type: MultilingualSchema, required: true })
  time: { en: string; ar: string };

  @Prop({ type: String ,required:true})
  image: string;

  @Prop({ type: Number, default: 0 })
  countOrders: number;

  // --- المصفوفات متعددة اللغات ---
  @Prop(MultilingualArraySchema) // array of {en: string, ar: string} objects
  featureServices: { en: string; ar: string }[];

  @Prop(MultilingualArraySchema) // array of {en: string, ar: string} objects
  filesNeeded: { en: string; ar: string }[];

  @Prop(MultilingualArraySchema) // array of {en: string, ar: string} objects
  stepGetService: { en: string; ar: string }[];

  @Prop({ type: String,required:true })
  vedio: string;

  @Prop({
    type: String,
    enum: ['pending', 'waitApprove', 'complete'],
    default: 'pending',
  })
  status: string;
}

export const ServiceSchema = SchemaFactory.createForClass(Service);