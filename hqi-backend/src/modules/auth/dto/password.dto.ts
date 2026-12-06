import { IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class PasswordDto { @ApiProperty() @IsString() @Length(1,255) currentPassword!:string; @ApiProperty({minLength:12}) @IsString() @Length(12,128) newPassword!:string; }
