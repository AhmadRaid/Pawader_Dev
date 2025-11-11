import { ObjectId, Types } from 'mongoose';
import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsOptional,
  IsArray,
  IsIn,
  IsMongoId,
} from 'class-validator';
import { Type } from 'class-transformer'; // 👈 إضافة هذا الاستيراد

export class CreateServiceDto {
  @IsString()
  @IsNotEmpty()
  readonly title: string;

  @IsString()
  @IsNotEmpty()
  readonly description: string;

  @IsMongoId()
  @IsNotEmpty()
  readonly categoryId: string;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  readonly rate?: number;

  @IsNotEmpty()
  @Type(() => Number)
  @IsNumber()
  readonly loyaltyPoints: number;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  readonly countRate?: number;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  readonly countUsers?: number;

  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  readonly price: number;

  @IsString()
  @IsNotEmpty()
  readonly period: string;

  @IsString()
  @IsNotEmpty()
  readonly time: string;

  @IsString()
  @IsOptional()
  readonly image?: string;

  @Type(() => Number) // 👈 تحويل القيمة القادمة إلى رقم
  @IsNumber()
  @IsOptional()
  readonly countOrders?: number;

  @IsArray()
  @IsOptional()
  readonly featureServices?: string[];

  @IsArray()
  @IsOptional()
  readonly filesNeeded?: string[];

  @IsArray()
  @IsOptional()
  readonly stepGetService?: string[];

  @IsString()
  @IsOptional()
  readonly vedio?: string;

  @IsIn(['pending', 'waitApprove', 'complete'])
  @IsOptional()
  readonly status?: 'pending' | 'waitApprove' | 'complete';
}
