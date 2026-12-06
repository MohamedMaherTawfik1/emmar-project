import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Require } from '../../common/decorators/access.decorator';
import { NameDto } from './dto/create-hotel.dto';
import { PatchNameDto } from './dto/update-hotel.dto';
import { HotelsService } from './hotels.service';
@ApiBearerAuth() @ApiTags('Hotels') @Controller('hotels') export class HotelsController {
 constructor(private readonly service:HotelsService) {}
 @Get() @Require('hotels.read') async list(@Req() req:any) {return this.service.list(req.user);}
 @Post() @Require('hotels.write') async create(@Req() req:any,@Body() dto:NameDto) {return this.service.create(req.user,dto);}
 @Patch(':id') @Require('hotels.write') async update(@Req() req:any,@Param('id') id:string,@Body() dto:PatchNameDto) {return this.service.update(req.user,id,dto);}
}
