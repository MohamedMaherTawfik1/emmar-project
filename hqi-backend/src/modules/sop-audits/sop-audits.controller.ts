import {Body,Controller,Get,Param,Post,Put,Query,Req,Res,UploadedFile,UseGuards,UseInterceptors} from '@nestjs/common';
import {FileInterceptor} from '@nestjs/platform-express';
import {ApiBearerAuth,ApiBody,ApiConsumes,ApiCreatedResponse,ApiExtraModels,ApiOkResponse,ApiOperation,ApiProduces,ApiTags,getSchemaPath} from '@nestjs/swagger';
import {Response} from 'express';
import {Require} from '../../common/decorators/access.decorator';
import {AnswerSopAuditDto,CompleteSopAuditDto,SopAuditFiltersDto,StartSopAuditDto,SopAuditResponseDto,SopChecklistSnapshotDto} from './dto/sop-audit.dto';
import {SopAuditEnabledGuard} from './sop-audit-enabled.guard';
import {SopAuditsService} from './sop-audits.service';
const auditResponse={schema:{type:'object',properties:{data:{$ref:getSchemaPath(SopAuditResponseDto)}}}};
const auditList={schema:{type:'object',properties:{data:{type:'array',items:{$ref:getSchemaPath(SopAuditResponseDto)}}}}};
const checklistList={schema:{type:'object',properties:{data:{type:'array',items:{$ref:getSchemaPath(SopChecklistSnapshotDto)}}}}};
@ApiExtraModels(SopAuditResponseDto,SopChecklistSnapshotDto) @ApiTags('S08 SOP audits — test only') @ApiBearerAuth() @UseGuards(SopAuditEnabledGuard) @Controller('sop-audits') export class SopAuditsController {
 constructor(private readonly service:SopAuditsService){}
 @Get('checklists') @Require('sop.audit.read') @ApiOkResponse(checklistList) @ApiOperation({summary:'List configured isolated test checklists'}) checklists(@Req() r:any){return this.service.checklists(r.user);}
 @Get() @Require('sop.audit.read') @ApiOkResponse(auditList) @ApiOperation({summary:'List scoped test SOP audits'}) list(@Req() r:any,@Query() dto:SopAuditFiltersDto){return this.service.list(r.user,dto);}
 @Get(':id') @Require('sop.audit.read') @ApiOkResponse(auditResponse) @ApiOperation({summary:'Resume an authorized test audit and its snapshot'}) get(@Req() r:any,@Param('id') id:string){return this.service.get(r.user,id);}
 @Post() @Require('sop.audit.write') @ApiCreatedResponse(auditResponse) @ApiOperation({summary:'Start a test SOP audit'}) start(@Req() r:any,@Body() dto:StartSopAuditDto){return this.service.start(r.user,dto);}
 @Put(':id/items/:itemId') @Require('sop.audit.write') @ApiOperation({summary:'Save an item answer, note and optional evidence'}) answer(@Req() r:any,@Param('id') id:string,@Param('itemId') itemId:string,@Body() dto:AnswerSopAuditDto){return this.service.answer(r.user,id,itemId,dto);}
 @Post(':id/complete') @Require('sop.audit.write') @ApiOperation({summary:'Complete an audit and calculate compliance excluding N/A'}) complete(@Req() r:any,@Param('id') id:string,@Body() dto:CompleteSopAuditDto){return this.service.complete(r.user,id,dto.version);}
 @Post(':id/evidence') @Require('sop.audit.write') @ApiConsumes('multipart/form-data') @ApiBody({schema:{type:'object',required:['file'],properties:{file:{type:'string',format:'binary'}}}}) @UseInterceptors(FileInterceptor('file',{limits:{fileSize:25*1024*1024}})) @ApiOperation({summary:'Upload optional evidence for an in-progress audit'}) upload(@Req() r:any,@Param('id') id:string,@UploadedFile() file:Express.Multer.File){return this.service.upload(r.user,id,file);}
 @Get(':id/evidence/:fileId') @Require('sop.audit.read') @ApiProduces('image/png','image/jpeg','image/webp','video/mp4') @ApiOkResponse({schema:{type:'string',format:'binary'}}) @ApiOperation({summary:'Download linked evidence within authorized scope'}) async download(@Req() r:any,@Param('id') id:string,@Param('fileId') fileId:string,@Res() res:Response){const f=await this.service.download(r.user,id,fileId);res.setHeader('Content-Type',f.mime);res.setHeader('Content-Disposition','attachment');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','private, no-store');f.stream.on('error',()=>{if(!res.headersSent)res.status(404).end();else res.destroy();});f.stream.pipe(res);}
}
