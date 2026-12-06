import { IsBoolean, IsOptional, IsString, Length } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
export class PatchNameDto { @ApiPropertyOptional() @IsOptional() @IsString() @Length(1,160) name?:string; @ApiPropertyOptional() @IsOptional() @IsBoolean() active?:boolean; }
