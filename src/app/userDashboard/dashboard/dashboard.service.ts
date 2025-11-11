// src/app/site/dashboard/dashboard.service.ts

import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Order } from '../../../schemas/order.schema';
import { User } from '../../../schemas/user.schema';
import { ActivityLog } from '../../../schemas/activity-log.schema';
import { ActivityLogService } from 'src/app/site/activity-log/activity-log.service';

// واجهة لإحصائيات الطلبات فقط
export interface OrderStats {
  totalOrders: number;
  inProgressOrders: number;
  completedOrders: number;
}

// واجهة ملخص لوحة التحكم (الإحصائيات ونقاط الولاء والأنشطة)
export interface DashboardSummary extends OrderStats {
  loyaltyPoints: number;
  latestActivities: ActivityLog[];
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<Order>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    private readonly activityLogService: ActivityLogService, 
  ) {}

  /**
   * يحسب إحصائيات الطلبات (الإجمالي، قيد التنفيذ، المكتملة) لمستخدم معين باستخدام Mongoose Aggregate.
   */
  private async getOrderStats(userId: Types.ObjectId | string): Promise<OrderStats> {
    const results = await this.orderModel.aggregate([
      // 1. تصفية الطلبات حسب المستخدم
      { $match: { user: new Types.ObjectId(userId) } },
      // 2. تجميع وحساب الإحصائيات
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          inProgressOrders: {
            $sum: {
              $cond: [
                { $in: ['$status', ['In_progress', 'Awaiting_Approval']] },
                1,
                0,
              ],
            },
          },
          completedOrders: {
            $sum: {
              $cond: [{ $eq: ['$status', 'completed'] }, 1, 0],
            },
          },
        },
      },
      // 3. إعادة هيكلة البيانات
      {
        $project: {
          _id: 0,
          totalOrders: 1,
          inProgressOrders: 1,
          completedOrders: 1,
        },
      },
    ]);

    // إرجاع النتيجة أو القيم الافتراضية إذا لم يتم العثور على طلبات
    return results[0] || { totalOrders: 0, inProgressOrders: 0, completedOrders: 0 };
  }

  /**
   * يجلب ملخص لوحة التحكم (الإحصائيات ونقاط الولاء وآخر 3 أنشطة).
   */
  async getDashboardSummary(userId: string): Promise<DashboardSummary> {
    const [orderStats, loyaltyPoints, latestActivities] = await Promise.all([
      this.getOrderStats(userId),
      this.getLoyaltyPoints(userId),
      this.activityLogService.getLatestActivities(userId, 3),
    ]);

    return {
      ...orderStats,
      loyaltyPoints,
      latestActivities,
    };
  }
  
  /**
   * يجلب نقاط الولاء للمستخدم.
   */
  private async getLoyaltyPoints(userId: string): Promise<number> {
    const user = await this.userModel.findById(userId).select('loyaltyPoints').exec();
    return user?.loyaltyPoints || 0;
  }

  /**
   * يجلب آخر 3 طلبات لمستخدم معين في نقطة نهاية مخصصة.
   */
  async getLatestOrders(userId: string): Promise<Order[]> {
    return this.orderModel.find({ user: userId })
      .select('status price orderDate')
      .sort({ orderDate: -1 }) 
      .limit(3) 
      .exec();
  }
}