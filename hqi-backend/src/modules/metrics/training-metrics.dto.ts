import {ApiProperty} from '@nestjs/swagger';
export class TrainingMetricsResultDto {
 @ApiProperty({nullable:true,example:'2026-12',description:'Month of scheduled plan date'}) month!:string|null;
 @ApiProperty({nullable:true}) hotelId!:string|null;
 @ApiProperty({nullable:true}) departmentId!:string|null;
 @ApiProperty({example:'Asia/Riyadh'}) timezone!:string;
 @ApiProperty() planned!:number;
 @ApiProperty() completed!:number;
 @ApiProperty() overdue!:number;
 @ApiProperty({nullable:true,description:'Completed / published planned * 100; null when no eligible plan'}) executionPercent!:number|null;
 @ApiProperty({nullable:true,description:'Distinct reports for eligible plans; null without training.report.read'}) reportCount!:number|null;
}
export class TrainingMetricsEnvelopeDto { @ApiProperty({type:TrainingMetricsResultDto}) data!:TrainingMetricsResultDto; }
