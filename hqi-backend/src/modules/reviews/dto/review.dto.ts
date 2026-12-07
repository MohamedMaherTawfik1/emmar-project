import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Length, Matches, Max, MaxLength, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
export const PLATFORMS=['Google','Booking','Agoda','Tripadvisor'] as const;
export const FOLLOW_UP=['بانتظار رد النزيل','غيّر تقييمه','حذف التقييم','لم يغيّر تقييمه'] as const;
export class CreateReviewDto {
 @ApiProperty() @IsString() @Length(1,64) hotelId!:string;
 @ApiProperty({enum:PLATFORMS}) @IsIn(PLATFORMS) platform!:string;
 @ApiProperty({format:'date'}) @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/) reviewDate!:string;
 @ApiPropertyOptional({nullable:true}) @IsOptional() @IsNumber({maxDecimalPlaces:2}) @Min(0) @Max(10) score?:number|null;
 @ApiProperty({enum:[5,10]}) @IsIn([5,10]) scoreMax!:number;
 @ApiProperty() @IsInt() @Min(1) @Max(5) stars!:number;
 @ApiProperty() @IsString() @Length(1,4000) note!:string;
 @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) bookingNo?:string;
 @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) guest?:string;
 @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(10) room?:string;
 @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160) item?:string;
 @ApiPropertyOptional() @IsOptional() @IsBoolean() contacted?:boolean;
 @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160) responder?:string;
 @ApiPropertyOptional({format:'date',nullable:true}) @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/) contactOn?:string|null;
 @ApiPropertyOptional({enum:['',...FOLLOW_UP]}) @IsOptional() @IsIn(['',...FOLLOW_UP]) followUpResult?:string;
 @ApiPropertyOptional({nullable:true}) @IsOptional() @IsInt() @Min(1) @Max(5) newStars?:number|null;
 @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(300) followUpNote?:string;
}
export class UpdateReviewDto extends PartialType(CreateReviewDto) { @ApiProperty() @IsInt() @Min(1) version!:number; }
export class ReviewFiltersDto {
 @ApiPropertyOptional() @IsOptional() @IsString() @Length(1,64) hotelId?:string;
 @ApiPropertyOptional({enum:PLATFORMS}) @IsOptional() @IsIn(PLATFORMS) platform?:string;
 @ApiPropertyOptional({format:'date'}) @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/) from?:string;
 @ApiPropertyOptional({format:'date'}) @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/) to?:string;
 @ApiPropertyOptional({enum:['yes','no']}) @IsOptional() @IsIn(['yes','no']) contacted?:string;
 @ApiPropertyOptional({enum:['yes','no']}) @IsOptional() @IsIn(['yes','no']) negative?:string;
 @ApiPropertyOptional() @IsOptional() @Type(()=>Number) @IsInt() @Min(1) @Max(100000) page?:number;
}
