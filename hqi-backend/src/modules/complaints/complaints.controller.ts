import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public, Require } from '../../common/decorators/access.decorator';
import { ActionDto, AssignDepartmentDto, ConfirmDto, CreateComplaintDto, VerifyDto } from './complaints.dto';
import { ComplaintsService } from './complaints.service';
@ApiTags('Complaints') @ApiBearerAuth() @Controller('complaints') export class ComplaintsController {
 constructor(private service:ComplaintsService) {}
 @Get() @Require('complaints.read') list(@Req() req:any){return this.service.list(req.user);}
 @Get('samples') @Require('complaints.verify') samples(@Req() req:any){return this.service.samples(req.user);}
 @Post('samples/:id/verify') @Require('complaints.verify') verify(@Req() req:any,@Param('id') id:string,@Body() dto:VerifyDto){return this.service.verify(req.user,id,dto);}
 @Get(':id') @Require('complaints.read') get(@Req() req:any,@Param('id') id:string){return this.service.get(req.user,id);}
 @Post() @Require('complaints.create') create(@Req() req:any,@Body() dto:CreateComplaintDto){return this.service.create(dto,req.user);}
 @Post(':id/assign') @Require('complaints.reply') assign(@Req() req:any,@Param('id') id:string,@Body() dto:AssignDepartmentDto){return this.service.assign(req.user,id,dto.departmentId);}
 @Post(':id/reply') @Require('complaints.reply') reply(@Req() req:any,@Param('id') id:string,@Body() dto:ActionDto){return this.service.act(req.user,id,dto);}
 @Post(':id/close') @Require('complaints.close') close(@Req() req:any,@Param('id') id:string,@Body() dto:ActionDto){return this.service.act(req.user,id,dto,true);}
}
@ApiTags('Guest complaints') @Controller('public/complaints') export class GuestComplaintsController {
 constructor(private service:ComplaintsService) {}
 @Public() @Get('options') options(@Req() req:any){return this.service.options();}
 @Public() @Post() create(@Req() req:any,@Body() dto:CreateComplaintDto){return this.service.create(dto,null);}
 @Public() @Get(':token') status(@Req() req:any,@Param('token') token:string){return this.service.guestStatus(token);}
 @Public() @Post(':token/confirmation') confirm(@Req() req:any,@Param('token') token:string,@Body() dto:ConfirmDto){return this.service.confirm(token,dto);}
}
