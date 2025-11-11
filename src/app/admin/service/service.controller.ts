import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  UseInterceptors,
  UploadedFile,
  Query,
  Req,
  UsePipes,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { generateUploadConfig } from 'src/config/upload.file.config';
import { ServiceAdminService } from './service.service';
import { AuthRequest } from 'src/interfaces/AuthRequest';
import { CreateServiceDto } from './dto/create-service.dto';
import { ParseJsonPipe } from 'src/common/pipes/parse-json-fields.pipe';

@Controller('admin/services')
export class ServiceAdminController {
  constructor(private readonly serviceService: ServiceAdminService) {}

@Post()
@UseInterceptors(FileInterceptor('image', generateUploadConfig('services')))
async create(
  @UploadedFile() image: Express.Multer.File,
  @Body() body: any,
) {
  // ✅ نحدد الحقول التي ممكن تأتي كسلاسل JSON
  const jsonFields = [
    'title',
    'description',
    'period',
    'time',
    'featureServices',
    'filesNeeded',
    'stepGetService',
  ];

  for (const field of jsonFields) {
    const value = body[field];

    if (!value) continue;

    // 👇 إذا كانت القيمة نصاً JSON نحاول نحولها
    if (typeof value === 'string') {
      try {
        body[field] = JSON.parse(value);
      } catch {
        console.warn(`⚠️ Could not parse "${field}"`);
      }
    }

    // 👇 إذا كانت مصفوفة من النصوص، نحاول نحول كل عنصر منها
    if (Array.isArray(value)) {
      body[field] = value.map((v) => {
        if (typeof v === 'string') {
          try {
            return JSON.parse(v);
          } catch {
            console.warn(`⚠️ Could not parse array item in "${field}"`);
            return v;
          }
        }
        return v;
      });
    }
  }

  // الآن كل القيم تحولت إلى كائنات حقيقية
  return this.serviceService.create(body, image);
}



  @Get()
  findAll(
    @Query('limit') limit: string,
    @Query('offset') offset: string,
    @Query('search') search: string,
    @Req() req: AuthRequest,
  ) {
    const queryParams = {
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
      search: search,
    };

    return this.serviceService.findAll(queryParams, req.lang);
  }

  @Get('stats')
  getServiceStats() {
    return this.serviceService.getServiceStats();
  }

  @Get(':serviceId')
  findById(@Param('id') id: string) {
    return this.serviceService.findById(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.serviceService.update(id, body);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.serviceService.delete(id);
  }
}
