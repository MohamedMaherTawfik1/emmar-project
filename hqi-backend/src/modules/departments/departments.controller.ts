import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Require } from '../../common/decorators/access.decorator';
import { NameDto } from './dto/create-department.dto';
import { PatchNameDto } from './dto/update-department.dto';
import { DepartmentsService } from './departments.service';
@ApiBearerAuth() @ApiTags('Departments') @Controller('departments') export class DepartmentsController {
 constructor(private readonly service:DepartmentsService) {}
 @Get() @Require('departments.read') async list(@Req() req:any) {return this.service.list(req.user);}
 @Post() @Require('departments.write') async create(@Req() req:any,@Body() dto:NameDto) {return this.service.create(req.user,dto);}
 @Patch(':id') @Require('departments.write') async update(@Req() req:any,@Param('id') id:string,@Body() dto:PatchNameDto) {return this.service.update(req.user,id,dto);}
}
