import { IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class RefreshDto { @ApiProperty() @IsString() @Length(20,2048) refreshToken!:string; }
