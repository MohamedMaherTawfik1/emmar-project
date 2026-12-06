import { IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class ResetPasswordDto { @ApiProperty({minLength:12}) @IsString() @Length(12,128) password!:string; }
