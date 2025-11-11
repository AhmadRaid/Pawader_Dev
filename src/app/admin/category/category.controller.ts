import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpStatus,
  HttpCode,
  Req,
  BadRequestException,
} from '@nestjs/common';
import { CreateCategoryDto } from './dto/create-category.dto';
import { CategoryAdminService } from './category.service';
import { AuthRequest } from 'src/interfaces/AuthRequest';

@Controller('admin/categories') 
export class CategoryAdminController {
  constructor(private readonly categoryService: CategoryAdminService) {}

  @Post()
  async create(@Body() body: any) {
    try {
      // ✅ نحاول تحويل الحقول التي تحتوي JSON نصي إلى كائن
      if (typeof body.name === 'string') body.name = JSON.parse(body.name);
      if (typeof body.description === 'string') body.description = JSON.parse(body.description);
    } catch (err) {
      throw new BadRequestException('Invalid JSON format in multilingual fields');
    }

    const dto: CreateCategoryDto = body;
    return this.categoryService.create(dto);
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
    
    // إرسال اللغة إلى الخدمة
    return this.categoryService.findAll(queryParams, req.lang); 
  }

  @Get(':categoryId')
  findById(@Param('categoryId') categoryId: string) {
    return this.categoryService.findById(categoryId);
  }
  
  @Patch(':categoryId')
  update(@Param('categoryId') categoryId: string, @Body() updateCategoryDto: any) {
    return this.categoryService.update(categoryId, updateCategoryDto);
  }

  @Delete(':categoryId')
  @HttpCode(HttpStatus.NO_CONTENT) 
  delete(@Param('categoryId') categoryId: string) {
    return this.categoryService.delete(categoryId);
  }
}