import { IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class CreateComplaintDto { @ApiProperty() @IsString() @Length(1,64) hotelId!:string; @ApiProperty() @IsString() @Length(1,64) categoryId!:string; @ApiProperty() @IsString() @Length(1,20) room!:string; @ApiProperty() @IsString() @Length(1,2000) description!:string; }
export class ActionDto { @ApiProperty() @IsString() @Length(1,2000) action!:string; }
export class ConfirmDto { @ApiProperty({enum:['yes','no']}) @IsIn(['yes','no']) answer!:'yes'|'no'; }
export class VerifyDto { @ApiProperty() @IsString() @Length(1,160) result!:string; @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) notes?:string; }

export class AssignDepartmentDto { @ApiProperty() @IsString() @Length(1,64) departmentId!:string; }
