import {Body,Controller,Get,Param,Post,Query,Req,Res,UploadedFile,UseInterceptors} from '@nestjs/common';
import {FileInterceptor} from '@nestjs/platform-express';
import {ApiBearerAuth,ApiBody,ApiConsumes,ApiCreatedResponse,ApiExtraModels,ApiOkResponse,ApiOperation,ApiProduces,ApiTags,getSchemaPath} from '@nestjs/swagger';
import {Response} from 'express';
import {Require} from '../../common/decorators/access.decorator';
import {CreateTrainingReportDto,TrainingReportFiltersDto,TrainingReportResponseDto} from './dto/training-report.dto';
import {TrainingReportsService} from './training-reports.service';
const single={schema:{type:'object',properties:{data:{$ref:getSchemaPath(TrainingReportResponseDto)}}}},many={schema:{type:'object',properties:{data:{type:'array',items:{$ref:getSchemaPath(TrainingReportResponseDto)}}}}};
@ApiExtraModels(TrainingReportResponseDto) @ApiBearerAuth() @ApiTags('S07 SOP training reports') @Controller('training-reports')
export class TrainingReportsController {
 constructor(private readonly service:TrainingReportsService){}
 @Get() @Require('training.report.read') @ApiOkResponse(many) @ApiOperation({summary:'List authorized training reports'}) list(@Req() req:any,@Query() dto:TrainingReportFiltersDto){return this.service.list(req.user,dto);}
 @Get(':id') @Require('training.report.read') @ApiOkResponse(single) @ApiOperation({summary:'View an authorized report'}) get(@Req() req:any,@Param('id') id:string){return this.service.get(req.user,id);}
 @Post() @Require('training.report.submit') @ApiCreatedResponse(single) @ApiOperation({summary:'Submit a report and complete its published training plan atomically'}) create(@Req() req:any,@Body() dto:CreateTrainingReportDto){return this.service.create(req.user,dto);}
 @Post('plans/:planId/evidence') @Require('training.report.submit') @ApiConsumes('multipart/form-data') @ApiBody({schema:{type:'object',required:['file'],properties:{file:{type:'string',format:'binary'}}}}) @UseInterceptors(FileInterceptor('file',{limits:{fileSize:25*1024*1024}})) @ApiOperation({summary:'Upload optional evidence for an authorized plan'}) upload(@Req() req:any,@Param('planId') planId:string,@UploadedFile() file:Express.Multer.File){return this.service.uploadEvidence(req.user,planId,file);}
 @Get(':id/evidence/:fileId') @Require('training.report.read') @ApiProduces('image/png','image/jpeg','image/webp','video/mp4') @ApiOkResponse({schema:{type:'string',format:'binary'}}) @ApiOperation({summary:'Download evidence attached to an authorized report'}) async evidence(@Req() req:any,@Param('id') id:string,@Param('fileId') fileId:string,@Res() res:Response){const file=await this.service.downloadEvidence(req.user,id,fileId);res.setHeader('Content-Type',file.mime);res.setHeader('Content-Disposition','attachment');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','private, no-store');file.stream.on('error',()=>{if(!res.headersSent)res.status(404).end();else res.destroy();});file.stream.pipe(res);}
}
