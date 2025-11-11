// activity-log/activity-log.service.ts

import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ActivityLog } from 'src/schemas/activity-log.schema';

@Injectable()
export class ActivityLogService {
  constructor(
    @InjectModel(ActivityLog.name)
    private readonly activityLogModel: Model<ActivityLog>,
  ) {}

  /**
   * يسجل حدثًا جديدًا في قاعدة البيانات.
   * @param userId مُعرف المستخدم المتأثر بالحدث.
   * @param description وصف للحدث.
   * @param activityType نوع الحدث (من enum).
   * @param metadata بيانات إضافية للحدث.
   */
  async logActivity(
    userId: Types.ObjectId,
    description: string,
    metadata: Record<string, any> = {},
  ): Promise<void> {
    await this.activityLogModel.create({
      user: userId,
      description,
      metadata,
    });
  }

  async getLatestActivities(userId: string, limit: number = 3): Promise<ActivityLog[]> {
    return this.activityLogModel.find({ user: userId })
      .sort({ createdAt: -1 }) // الأحدث أولاً
      .limit(limit)
      .exec();
  }


  
}