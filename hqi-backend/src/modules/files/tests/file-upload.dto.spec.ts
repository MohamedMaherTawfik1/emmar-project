import { ValidationPipe } from '@nestjs/common';
import { FileUploadDto } from '../dto/file-upload.dto';
describe('multipart file DTO',()=>{it('accepts multipart metadata with the global whitelist validation',async()=>{const pipe=new ValidationPipe({whitelist:true,forbidNonWhitelisted:true,transform:true});const dto=await pipe.transform({hotelId:'hotel',departmentId:'department'},{type:'body',metatype:FileUploadDto});expect(dto.hotelId).toBe('hotel');expect(dto.departmentId).toBe('department');});});
