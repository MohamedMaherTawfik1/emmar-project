import { IsEmail, IsString, Length, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class LoginDto { @ApiProperty() @IsEmail() @MaxLength(255) email!:string; @ApiProperty() @IsString() @Length(1,255) password!:string; }
