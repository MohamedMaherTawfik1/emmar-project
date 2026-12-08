import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Require } from '../../common/decorators/access.decorator';
import { CreateUserDto } from './dto/create-user.dto';
import { PatchUserDto } from './dto/update-user.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UsersService } from './users.service';
@ApiBearerAuth() @ApiTags('Users') @Controller('users') export class UsersController {
 constructor(private readonly service:UsersService) {}
 @Get() @Require('users.read') async list(@Req() req:any,@Query('page') pg:any) {return this.service.list(req.user,pg);}
 @Get('assignable-hotels') @Require('users.write') async assignableHotels(@Req() req:any) {return this.service.assignableHotels(req.user);}
 @Get(':id') @Require('users.read') async get(@Req() req:any,@Param('id') id:string) {return this.service.get(req.user,id);}
 @Post() @Require('users.write') async create(@Req() req:any,@Body() dto:CreateUserDto) {return this.service.create(req.user,dto);}
 @Post(':id/reset-password') @Require('users.write') async resetPassword(@Req() req:any,@Param('id') id:string,@Body() dto:ResetPasswordDto) {return this.service.resetPassword(req.user,id,dto);}
 @Patch(':id') @Require('users.write') async update(@Req() req:any,@Param('id') id:string,@Body() dto:PatchUserDto) {return this.service.update(req.user,id,dto);}
}
