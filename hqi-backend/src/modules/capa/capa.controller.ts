import { Body, Controller, Get, Param, Post, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { Require } from '../../common/decorators/access.decorator';
import { AssignActionDto, DepartmentReplyDto, VerifyActionDto } from './capa.dto';
import { CapaService } from './capa.service';
@ApiBearerAuth() @ApiTags('Corrective actions') @Controller('capa') export class CapaController {
 constructor(private service:CapaService) {}
 @Get() @Require('capa.read') list(@Req() r:any){return this.service.list(r.user);}
 @Get('departments') @Require('capa.assign') departments(){return this.service.departments();}
 @Get(':id') @Require('capa.read') get(@Req() r:any,@Param('id') id:string){return this.service.detail(r.user,id);}
 @Post(':id/assign') @Require('capa.assign') assign(@Req() r:any,@Param('id') id:string,@Body() dto:AssignActionDto){return this.service.assign(r.user,id,dto);}
 @Post(':id/reply') @Require('capa.reply') reply(@Req() r:any,@Param('id') id:string,@Body() dto:DepartmentReplyDto){return this.service.reply(r.user,id,dto);}
 @Post(':id/close') @Require('capa.close') close(@Req() r:any,@Param('id') id:string){return this.service.close(r.user,id);}
 @Post(':id/verify') @Require('capa.verify') verify(@Req() r:any,@Param('id') id:string,@Body() dto:VerifyActionDto){return this.service.verify(r.user,id,dto);}
 @Get(':id/files/:fileId') @Require('capa.read') async file(@Req() r:any,@Param('id') id:string,@Param('fileId') fileId:string,@Res() res:Response){const file=await this.service.file(r.user,id,fileId);res.setHeader('Content-Type',file.mime);res.setHeader('Content-Disposition','attachment');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','private, no-store');file.stream.on('error',()=>{if(!res.headersSent)res.status(404).end();else res.destroy();}); file.stream.pipe(res);}
}
