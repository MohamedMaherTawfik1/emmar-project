import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Length, Matches } from 'class-validator';
export class MetricsQueryDto {
 @ApiPropertyOptional({description:'Assigned hotel; omit for all visible hotels'}) @IsOptional() @IsString() @Length(1,64) hotelId?:string;
 @ApiPropertyOptional({format:'date',description:'Inclusive Asia/Riyadh business date'}) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) from?:string;
 @ApiPropertyOptional({format:'date',description:'Inclusive Asia/Riyadh business date'}) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) to?:string;
}

export class ReportQueryDto extends MetricsQueryDto {
 @ApiPropertyOptional({enum:['weekly','monthly'],default:'monthly'}) @IsOptional() @IsIn(['weekly','monthly']) kind?:'weekly'|'monthly';
}

export class KpiQueryDto {
 @ApiPropertyOptional({description:'Business month YYYY-MM'}) @IsOptional() @Matches(/^[1-9]\d{3}-(0[1-9]|1[0-2])$/) month?:string;
 @ApiPropertyOptional({description:'Assigned hotel'}) @IsOptional() @IsString() @Length(1,64) hotelId?:string;
}
