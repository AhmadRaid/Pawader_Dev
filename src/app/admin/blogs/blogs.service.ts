import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Blog } from 'src/schemas/blog.schema';
import { FindAllQuery } from 'src/interfaces/FindAllQuery';
import { CreateBlogDto } from './dto/create-blog.dto';

interface TransformedCreateBlogData
  extends Omit<CreateBlogDto, 'categoryId' | 'createdBy' | 'tags'> {
  // Title and Description are now objects in the DTO, so we don't need to omit/change them
  categoryId: Types.ObjectId;
  createdBy: Types.ObjectId;
  tags: Types.ObjectId[];
}


@Injectable()
export class BlogAdminService {
  constructor(@InjectModel(Blog.name) private blogModel: Model<Blog>) {}

  async create(
    createBlogDto: CreateBlogDto,
    image: Express.Multer.File,
  ): Promise<Blog> {
    const transformedTags = createBlogDto.tags.map(id => new Types.ObjectId(id as any)); 

    const blogData = {
      createdBy:new Types.ObjectId(createBlogDto.createdBy),
      categoryId: new Types.ObjectId(createBlogDto.categoryId as any), 
      tags: transformedTags, 
      image: image ? image.path : createBlogDto.image || null,
      ...createBlogDto,
    };

    const createdBlog = new this.blogModel(blogData);
    return createdBlog.save();

  }

  async findAll({ limit, offset, search }: FindAllQuery) {
    const matchQuery: any = {};
    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      // Updated search to target multilingual fields
      matchQuery.$or = [
        { 'title.en': regex },
        { 'title.ar': regex },
        { 'description.en': regex },
        { 'description.ar': regex },
      ];
    }

    const aggregationPipeline: any[] = [
      ...(Object.keys(matchQuery).length > 0 ? [{ $match: matchQuery }] : []),

      { $sort: { createdAt: -1 } },

      {
        $lookup: {
          from: 'categories',
          localField: 'categoryId',
          foreignField: '_id',
          as: 'categoryInfo',
        },
      },
      { $unwind: { path: '$categoryInfo', preserveNullAndEmptyArrays: true } },

      {
        $lookup: {
          from: 'users',
          localField: 'createdBy',
          foreignField: '_id',
          as: 'creatorInfo',
        },
      },
      { $unwind: { path: '$creatorInfo', preserveNullAndEmptyArrays: true } },

      {
        $lookup: {
          from: 'tags',
          localField: 'tags',
          foreignField: '_id',
          as: 'tagsInfo',
        },
      },

      { $skip: offset || 0 },
      { $limit: limit || 10 },

      {
        $project: {
          _id: 1,
          title: 1,
          description: 1,
          content: 1,
          image: 1,
          estimateReadTime: 1,
          feature: 1,
          countRead: 1,
          createdAt: 1,
          updatedAt: 1,

          category: {
            _id: '$categoryInfo._id',
            name: '$categoryInfo.name',
            slug: '$categoryInfo.slug',
          },
          createdBy: {
            _id: '$creatorInfo._id',
            name: '$creatorInfo.name',
            email: '$creatorInfo.email',
          },
          tags: '$tagsInfo',
        },
      },
    ];

    const [blogs, totalCount] = await Promise.all([
      this.blogModel.aggregate(aggregationPipeline).exec(),
      this.blogModel.countDocuments(matchQuery).exec(),
    ]);

    return {
      total: totalCount,
      data: blogs,
    };
  }

  async findById(id: string): Promise<Blog> {
    const blog = await this.blogModel
      .findById(id)
      .populate('createdBy')
      .populate('categoryId')
      .populate('tags');
    if (!blog) throw new NotFoundException('Blog not found');
    return blog;
  }

  async update(blogId: string, data: any): Promise<Blog> {
    const blog = await this.blogModel.findByIdAndUpdate(blogId, data, {
      new: true,
    });
    if (!blog) throw new NotFoundException('Blog not found');
    return blog;
  }

  async delete(id: string): Promise<Blog> {
    const blog = await this.blogModel.findByIdAndDelete(id);
    if (!blog) throw new NotFoundException('Blog not found');
    return blog;
  }
}
