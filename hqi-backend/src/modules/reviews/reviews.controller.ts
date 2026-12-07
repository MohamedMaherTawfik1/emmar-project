import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Require } from '../../common/decorators/access.decorator';
import { CreateReviewDto, ReviewFiltersDto, UpdateReviewDto } from './dto/review.dto';
import { ReviewsService } from './reviews.service';
@ApiTags('Manual reviews') @ApiBearerAuth() @Controller('reviews') export class ReviewsController {
 constructor(private service:ReviewsService) {}
 @Get() @Require('reviews.read') list(@Req() r:any,@Query() f:ReviewFiltersDto){return this.service.list(r.user,f);}
 @Get('stats') @Require('reviews.read') stats(@Req() r:any,@Query() f:ReviewFiltersDto){return this.service.stats(r.user,f);}
 @Get(':id') @Require('reviews.read') get(@Req() r:any,@Param('id') id:string){return this.service.get(r.user,id);}
 @Post() @Require('reviews.write') create(@Req() r:any,@Body() dto:CreateReviewDto){return this.service.create(r.user,dto);}
 @Patch(':id') @Require('reviews.write') update(@Req() r:any,@Param('id') id:string,@Body() dto:UpdateReviewDto){return this.service.update(r.user,id,dto);}
}
