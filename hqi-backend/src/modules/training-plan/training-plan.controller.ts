import {Body,Controller,Get,Param,Patch,Post,Query,Req} from '@nestjs/common';
import {ApiBearerAuth,ApiCreatedResponse,ApiExtraModels,ApiOkResponse,ApiOperation,ApiTags,getSchemaPath} from '@nestjs/swagger';
import {Require} from '../../common/decorators/access.decorator';
import {CreateTrainingPlanDto,TrainingPlanFiltersDto,TrainingPlanVersionDto,UpdateTrainingPlanDto,TrainingPlanResponseDto} from './dto/training-plan.dto';
import {TrainingPlanService} from './training-plan.service';
const single={schema:{type:'object',properties:{data:{$ref:getSchemaPath(TrainingPlanResponseDto)}}}};
const collection={schema:{type:'object',properties:{data:{type:'array',items:{$ref:getSchemaPath(TrainingPlanResponseDto)}}}}};
@ApiExtraModels(TrainingPlanResponseDto) @ApiTags('S06 Monthly training plans') @ApiBearerAuth() @Controller('training-plans')
export class TrainingPlanController {
 constructor(private readonly service:TrainingPlanService){}
 @Get() @Require('training.plan.read') @ApiOkResponse(collection) @ApiOperation({summary:'List authorized monthly training plans'}) list(@Req() req:any,@Query() f:TrainingPlanFiltersDto){return this.service.list(req.user,f);}
 @Get(':id') @Require('training.plan.read') @ApiOkResponse(single) @ApiOperation({summary:'Get a plan in your scope'}) get(@Req() req:any,@Param('id') id:string){return this.service.get(req.user,id);}
 @Post() @Require('training.plan.manage') @ApiCreatedResponse(single) @ApiOperation({summary:'Create a draft training plan'}) create(@Req() req:any,@Body() dto:CreateTrainingPlanDto){return this.service.create(req.user,dto);}
 @Patch(':id') @Require('training.plan.manage') @ApiOkResponse(single) @ApiOperation({summary:'Edit a draft using its version'}) update(@Req() req:any,@Param('id') id:string,@Body() dto:UpdateTrainingPlanDto){return this.service.update(req.user,id,dto);}
 @Post(':id/publish') @Require('training.plan.manage') @ApiCreatedResponse(single) @ApiOperation({summary:'Publish a draft to authorized departments'}) publish(@Req() req:any,@Param('id') id:string,@Body() dto:TrainingPlanVersionDto){return this.service.transition(req.user,id,dto.version,'publish');}
 @Post(':id/cancel') @Require('training.plan.manage') @ApiCreatedResponse(single) @ApiOperation({summary:'Cancel a draft or published plan'}) cancel(@Req() req:any,@Param('id') id:string,@Body() dto:TrainingPlanVersionDto){return this.service.transition(req.user,id,dto.version,'cancel');}
}
