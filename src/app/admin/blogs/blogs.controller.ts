import { Types } from 'mongoose';
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Delete,
  Query,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { BlogAdminService } from './blogs.service';
import { FindAllQuery } from 'src/interfaces/FindAllQuery';
import { FileInterceptor } from '@nestjs/platform-express';
import { generateUploadConfig } from 'src/config/upload.file.config';
import { CreateBlogDto } from './dto/create-blog.dto';

@Controller('admin/blogs')
export class BlogsAdminController {
  constructor(private readonly blogAdminService: BlogAdminService) {}

  @UseInterceptors(FileInterceptor('image', generateUploadConfig('blogs')))
  @Post()
  async create(
    @Body() createBlogDto: any,
    @UploadedFile() image: Express.Multer.File,
  ) {
    try {
      if (typeof createBlogDto.title === 'string')
        createBlogDto.title = JSON.parse(createBlogDto.title);
      if (typeof createBlogDto.description === 'string')
        createBlogDto.description = JSON.parse(createBlogDto.description);
      if (typeof createBlogDto.content === 'string')
        createBlogDto.content = JSON.parse(createBlogDto.content);
    } catch (err) {
      throw new BadRequestException(
        'Invalid JSON format in multilingual fields',
      );
    }

    const dto: CreateBlogDto = createBlogDto;
    return this.blogAdminService.create(createBlogDto, image);
  }

  @Get()
  findAll(
    @Query('limit') limit: string,
    @Query('offset') offset: string,
    @Query('search') search: string,
  ) {
    const queryParams: FindAllQuery = {
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
      search: search || undefined,
    };

    return this.blogAdminService.findAll(queryParams);
  }

  @Get(':blogId')
  findById(@Param('blogId') blogId: string) {
    return this.blogAdminService.findById(blogId);
  }

  @Patch(':blogId')
  update(@Param('blogId') blogId: string, @Body() body: any) {
    return this.blogAdminService.update(blogId, body);
  }

  @Delete(':blogId')
  delete(@Param('blogId') blogId: string) {
    return this.blogAdminService.delete(blogId);
  }
}
