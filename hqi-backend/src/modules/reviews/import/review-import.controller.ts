import { Body, Controller, Get, Param, Post, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiProduces, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { Require } from '../../../common/decorators/access.decorator';
import { CommitImportDto, PreviewImportDto } from './import.dto';
import { ReviewImportService } from './review-import.service';
@ApiTags('Review imports') @ApiBearerAuth() @Controller('review-import')
export class ReviewImportController {
 constructor(private service:ReviewImportService) {}
 @Get('template') @Require('reviews.write') @ApiProduces('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
 async template(@Res() res:Response){const content=await this.service.template();res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');res.setHeader('Content-Disposition','attachment; filename="reviews-template.xlsx"');res.send(content);}
 @Post('preview') @Require('reviews.write') @UseInterceptors(FileInterceptor('file',{limits:{fileSize:2*1024*1024,files:1}})) @ApiConsumes('multipart/form-data') @ApiBody({schema:{type:'object',required:['hotelId','file'],properties:{hotelId:{type:'string'},file:{type:'string',format:'binary'}}}})
 preview(@Req() req:any,@Body() body:PreviewImportDto,@UploadedFile() file:Express.Multer.File){return this.service.preview(req.user,body.hotelId,file);}
 @Post(':id/commit') @Require('reviews.write') commit(@Req() req:any,@Param('id') id:string,@Body() body:CommitImportDto){return this.service.commit(req.user,id,body.rowNumbers);}
}
