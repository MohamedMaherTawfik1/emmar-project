import { Body, Controller, Get, Param, ParseIntPipe, Post, Put, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Require } from '../../common/decorators/access.decorator';
import { AnswerDto, CompleteDto, ObservationDto, StartInspectionDto, StartWalkDto } from './inspections.dto';
import { InspectionsService } from './inspections.service';
@ApiBearerAuth() @ApiTags('Inspections') @Controller('inspections') export class InspectionsController {
 constructor(private service:InspectionsService) {}
 @Get('checklists') @Require('inspections.read') checklists(){return this.service.checklists();}
 @Get() @Require('inspections.read') list(@Req() r:any){return this.service.list(r.user);}
 @Post() @Require('inspections.write') start(@Req() r:any,@Body() dto:StartInspectionDto){return this.service.start(r.user,dto);}
 @Get(':id') @Require('inspections.read') get(@Req() r:any,@Param('id') id:string){return this.service.report(r.user,id);}
 @Put(':id/items/:index') @Require('inspections.write') answer(@Req() r:any,@Param('id') id:string,@Param('index',ParseIntPipe) index:number,@Body() dto:AnswerDto){return this.service.answer(r.user,id,index,dto);}
 @Post(':id/complete') @Require('inspections.write') complete(@Req() r:any,@Param('id') id:string,@Body() dto:CompleteDto){return this.service.complete(r.user,id,dto);}
}
@ApiBearerAuth() @ApiTags('Walks') @Controller('walks') export class WalksController {
 constructor(private service:InspectionsService) {}
 @Get() @Require('walks.read') list(@Req() r:any){return this.service.walks(r.user);}
 @Post() @Require('walks.write') start(@Req() r:any,@Body() dto:StartWalkDto){return this.service.startWalk(r.user,dto);}
 @Get(':id') @Require('walks.read') get(@Req() r:any,@Param('id') id:string){return this.service.walk(r.user,id);}
 @Post(':id/observations') @Require('walks.write') observe(@Req() r:any,@Param('id') id:string,@Body() dto:ObservationDto){return this.service.observe(r.user,id,dto);}
 @Post(':id/complete') @Require('walks.write') complete(@Req() r:any,@Param('id') id:string){return this.service.finishWalk(r.user,id);}
}
