import { Module } from '@nestjs/common';
import { InspectionsController, WalksController } from './inspections.controller';
import { InspectionsService } from './inspections.service';
@Module({controllers:[InspectionsController,WalksController],providers:[InspectionsService]})
export class InspectionsModule {}
