import { Module } from '@nestjs/common';
import { ComplaintsController, GuestComplaintsController } from './complaints.controller';
import { ComplaintsService } from './complaints.service';
@Module({controllers:[ComplaintsController,GuestComplaintsController],providers:[ComplaintsService]})
export class ComplaintsModule {}
