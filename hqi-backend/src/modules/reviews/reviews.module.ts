import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Review } from './entities/review.entity';
import { ReviewEvent } from './entities/review-event.entity';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { ReviewImportController } from './import/review-import.controller';
import { ReviewImportService } from './import/review-import.service';
@Module({imports:[TypeOrmModule.forFeature([Review,ReviewEvent])],controllers:[ReviewsController,ReviewImportController],providers:[ReviewsService,ReviewImportService]})
export class ReviewsModule {}
