import {Module} from '@nestjs/common';
import {TypeOrmModule} from '@nestjs/typeorm';
import {TrainingPlan} from './entities/training-plan.entity';
import {TrainingPlanController} from './training-plan.controller';
import {TrainingPlanService} from './training-plan.service';
@Module({imports:[TypeOrmModule.forFeature([TrainingPlan])],controllers:[TrainingPlanController],providers:[TrainingPlanService],exports:[TrainingPlanService]})
export class TrainingPlanModule {}
