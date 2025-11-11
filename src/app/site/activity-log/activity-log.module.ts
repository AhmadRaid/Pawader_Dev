// activity-log/activity-log.module.ts

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ActivityLogService } from './activity-log.service';
import { ActivityLog, ActivityLogSchema } from 'src/schemas/activity-log.schema';

@Module({
  imports: [
    // 1. تسجيل موديل ActivityLog في Mongoose
    MongooseModule.forFeature([
      { name: ActivityLog.name, schema: ActivityLogSchema },
    ]),
  ],
  providers: [ActivityLogService],
  exports: [ActivityLogService], 
})
export class ActivityLogModule {}