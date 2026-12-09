import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger';
import {ArrayMaxSize,ArrayUnique,IsArray,IsDateString,IsInt,IsOptional,IsString,Length,Matches,Min} from 'class-validator';
export class CreateTrainingReportDto {
 @ApiProperty() @IsString() @Length(1,64) planId!:string;
 @ApiProperty({minimum:1,description:'Current plan version'}) @IsInt() @Min(1) planVersion!:number;
 @ApiProperty({format:'date',example:'2027-02-14'}) @IsDateString({strict:true}) @Matches(/^[1-9]\d{3}-\d{2}-\d{2}$/) executionDate!:string;
 @ApiProperty() @IsString() @Length(1,200) topic!:string;
 @ApiProperty() @IsString() @Length(1,160) trainer!:string;
 @ApiProperty() @IsString() @Length(1,160) targetJob!:string;
 @ApiPropertyOptional({type:[String],description:'Optional previously uploaded evidence IDs; at most 50 per request'}) @IsOptional() @IsArray() @ArrayUnique() @ArrayMaxSize(50) @IsString({each:true}) @Length(1,64,{each:true}) evidenceIds?:string[];
}
export class TrainingReportFiltersDto {
 @ApiPropertyOptional({example:'2027-02'}) @IsOptional() @Matches(/^[1-9]\d{3}-(0[1-9]|1[0-2])$/) month?:string;
 @ApiPropertyOptional() @IsOptional() @IsString() @Length(1,64) hotelId?:string;
 @ApiPropertyOptional() @IsOptional() @IsString() @Length(1,64) departmentId?:string;
 @ApiPropertyOptional() @IsOptional() @IsString() @Length(1,64) planId?:string;
}
export class TrainingReportResponseDto {
 @ApiProperty() id!:string; @ApiProperty() planId!:string; @ApiProperty() hotelId!:string; @ApiProperty() departmentId!:string;
 @ApiProperty({format:'date'}) executionDate!:string; @ApiProperty() topic!:string; @ApiProperty() trainer!:string; @ApiProperty() targetJob!:string;
 @ApiProperty() createdBy!:string; @ApiProperty({format:'date-time'}) createdAt!:Date; @ApiProperty({type:[String]}) evidenceIds!:string[];
}
