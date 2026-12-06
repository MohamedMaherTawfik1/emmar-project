import { IsBoolean, IsOptional, IsString, Length } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class NameDto { @ApiProperty() @IsString() @Length(1,160) name!:string; @ApiPropertyOptional() @IsOptional() @IsBoolean() active?:boolean; }
