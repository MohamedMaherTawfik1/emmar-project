import {ApiProperty,ApiPropertyOptional,PartialType} from '@nestjs/swagger';
import {IsDateString,IsInt,IsOptional,IsString,Length,Matches,Min} from 'class-validator';
export class CreateTrainingPlanDto {
 @ApiProperty() @IsString() @Length(1,64) hotelId!:string;
 @ApiProperty() @IsString() @Length(1,64) departmentId!:string;
 @ApiProperty() @IsString() @Length(1,200) topic!:string;
 @ApiProperty({example:'2027-02-14',description:'Asia/Riyadh calendar date'}) @IsDateString({strict:true}) @Matches(/^[1-9]\d{3}-\d{2}-\d{2}$/) trainingDate!:string;
 @ApiProperty({example:'09:30',description:'24-hour Asia/Riyadh local time'}) @Matches(/^([01]\d|2[0-3]):[0-5]\d$/) trainingTime!:string;
 @ApiProperty() @IsString() @Length(1,160) trainer!:string;
 @ApiPropertyOptional({nullable:true,type:String}) @IsOptional() @IsString() @Length(1,160) sopReference?:string|null;
}
export class UpdateTrainingPlanDto extends PartialType(CreateTrainingPlanDto) {
 @ApiProperty({minimum:1,description:'Current version for optimistic concurrency'}) @IsInt() @Min(1) version!:number;
}
export class TrainingPlanVersionDto { @ApiProperty({minimum:1}) @IsInt() @Min(1) version!:number; }
export class TrainingPlanFiltersDto {
 @ApiPropertyOptional({example:'2027-02'}) @IsOptional() @Matches(/^[1-9]\d{3}-(0[1-9]|1[0-2])$/) month?:string;
 @ApiPropertyOptional() @IsOptional() @IsString() @Length(1,64) hotelId?:string;
 @ApiPropertyOptional() @IsOptional() @IsString() @Length(1,64) departmentId?:string;
}
/** Public representation; status is persisted workflow state, state includes the derived schedule. */
export class TrainingPlanResponseDto {
 @ApiProperty() id!:string;
 @ApiProperty() hotelId!:string;
 @ApiProperty() departmentId!:string;
 @ApiProperty() topic!:string;
 @ApiProperty({format:'date'}) trainingDate!:string;
 @ApiProperty({example:'09:30'}) trainingTime!:string;
 @ApiProperty() trainer!:string;
 @ApiProperty({nullable:true,type:String}) sopReference!:string|null;
 @ApiProperty({enum:['draft','published','cancelled']}) status!:string;
 @ApiProperty({enum:['draft','scheduled','overdue','completed','cancelled']}) state!:string;
 @ApiProperty({example:'Asia/Riyadh'}) timezone!:string;
 @ApiProperty({nullable:true,type:String,format:'date-time'}) publishedAt!:Date|null;
 @ApiProperty({nullable:true,type:String}) publishedBy!:string|null;
 @ApiProperty({nullable:true,type:String,format:'date-time'}) cancelledAt!:Date|null;
 @ApiProperty({nullable:true,type:String}) cancelledBy!:string|null;
 @ApiProperty({nullable:true,type:String,format:'date-time',description:'Reserved for S07 execution reports'}) completedAt!:Date|null;
 @ApiProperty() createdBy!:string;
 @ApiProperty({format:'date-time'}) createdAt!:Date;
 @ApiProperty({format:'date-time'}) updatedAt!:Date;
 @ApiProperty() version!:number;
}
