import { IsOptional, IsString, Length } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class FileUploadDto { @ApiProperty() @IsString() @Length(1,64) hotelId!:string; @ApiPropertyOptional() @IsOptional() @IsString() @Length(1,64) departmentId?:string; @ApiProperty({type:'string',format:'binary'}) @IsOptional() file!:any; }
