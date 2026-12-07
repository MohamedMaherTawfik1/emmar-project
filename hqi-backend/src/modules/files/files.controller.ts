import { Body, Controller, Get, Param, Post, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { Require } from '../../common/decorators/access.decorator';
import { FileUploadDto } from './dto/file-upload.dto';
import { FilesService } from './files.service';
@ApiBearerAuth() @ApiTags('Files') @Controller('files') export class FilesController {
 constructor(private readonly service:FilesService) {}
 @Post() @Require('files.write') @ApiConsumes('multipart/form-data') @ApiBody({type:FileUploadDto}) @UseInterceptors(FileInterceptor('file',{limits:{fileSize:25*1024*1024}})) async upload(@Req() req:any,@Body() dto:FileUploadDto,@UploadedFile() file:Express.Multer.File) {return this.service.upload(req.user,dto,file); }
 @Get(':id') @Require('files.read') async download(@Req() req:any,@Param('id') id:string,@Res() res:Response) {const file=await this.service.download(req.user,id); res.setHeader('Content-Type',file.mime); res.setHeader('Content-Disposition','attachment'); res.setHeader('X-Content-Type-Options','nosniff'); res.setHeader('Cache-Control','private, no-store'); file.stream.on('error',()=>{if(!res.headersSent)res.status(404).end();else res.destroy();}); file.stream.pipe(res); }
}
