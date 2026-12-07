import { ArrayMaxSize, ArrayNotEmpty, ArrayUnique, IsArray, IsInt, IsString, Length, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class PreviewImportDto { @ApiProperty() @IsString() @Length(1,64) hotelId!:string; }
export class CommitImportDto { @ApiProperty({type:[Number]}) @IsArray() @ArrayNotEmpty() @ArrayUnique() @ArrayMaxSize(1000) @IsInt({each:true}) @Min(2,{each:true}) rowNumbers!:number[]; }
