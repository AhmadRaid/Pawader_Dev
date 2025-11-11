import { IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateOrderStep1Dto {
  @IsNotEmpty()
  @IsMongoId()
  readonly serviceId: string; // يُستخدم جلب السعر منه

  @IsNotEmpty()
  @IsMongoId()
  readonly userId: string;

  @IsOptional()
  @IsString()
  readonly notes?: string;
}