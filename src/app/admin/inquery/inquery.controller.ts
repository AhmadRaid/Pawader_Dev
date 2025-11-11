import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { InqueryAdminService } from './inquery.service';

@Controller('admin/inquery')
export class InqueryAdminController {
constructor(private readonly inqueryAdminService: InqueryAdminService) {}

  @Get()
  findAll() {
    return this.inqueryAdminService.findAll();
  }

  @Get(':InqueryId')
  findById(@Param('InqueryId') InqueryId: string) {
    return this.inqueryAdminService.findById(InqueryId);
  }

  @Patch(':InqueryId')
  update(@Param('InqueryId') InqueryId: string, @Body() body: any) {
    return this.inqueryAdminService.update(InqueryId, body);
  }

  @Delete(':InqueryId')
  delete(@Param('InqueryId') InqueryId: string) {
    return this.inqueryAdminService.delete(InqueryId);
  }
}
