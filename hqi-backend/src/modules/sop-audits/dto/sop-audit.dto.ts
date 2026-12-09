import {ApiProperty,ApiPropertyOptional} from '@nestjs/swagger';
import {ArrayMaxSize,ArrayUnique,IsArray,IsIn,IsInt,IsOptional,IsString,Length,Matches,Min} from 'class-validator';
export class StartSopAuditDto {
 @ApiProperty() @IsString() @Length(1,64) hotelId!:string;
 @ApiProperty() @IsString() @Length(1,64) departmentId!:string;
 @ApiProperty({example:'TEST-SOP-EXAMPLE'}) @IsString() @Length(1,80) @Matches(/^TEST-SOP-[A-Z0-9-]+$/) checklistId!:string;
}
export class AnswerSopAuditDto {
 @ApiProperty({minimum:1}) @IsInt() @Min(1) version!:number;
 @ApiProperty({enum:['compliant','non_compliant','not_applicable']}) @IsIn(['compliant','non_compliant','not_applicable']) result!:'compliant'|'non_compliant'|'not_applicable';
 @ApiPropertyOptional({nullable:true,type:String}) @IsOptional() @IsString() @Length(0,2000) note?:string|null;
 @ApiPropertyOptional({type:[String],description:'Optional evidence IDs, replaces this item’s evidence links'}) @IsOptional() @IsArray() @ArrayUnique() @ArrayMaxSize(50) @IsString({each:true}) @Length(1,64,{each:true}) evidenceIds?:string[];
}
export class CompleteSopAuditDto { @ApiProperty({minimum:1}) @IsInt() @Min(1) version!:number; }
export class SopAuditFiltersDto { @ApiPropertyOptional() @IsOptional() @IsString() @Length(1,64) hotelId?:string; @ApiPropertyOptional() @IsOptional() @IsString() @Length(1,64) departmentId?:string; }
export class SopChecklistItemDto { @ApiProperty({example:'TEST-ITEM-A'}) id!:string; @ApiProperty() text!:string; }
export class SopChecklistSnapshotDto { @ApiProperty({example:'TEST-SOP-FIXTURE'}) id!:string; @ApiProperty() title!:string; @ApiProperty({type:[SopChecklistItemDto]}) items!:SopChecklistItemDto[]; }
export class SopAuditSummaryDto { @ApiProperty() compliant!:number; @ApiProperty() nonCompliant!:number; @ApiProperty() notApplicable!:number; @ApiProperty() evaluated!:number; @ApiProperty({type:Number,nullable:true,description:'compliant / (compliant + non-compliant) × 100; null when none evaluated'}) percent!:number|null; }
export class SopAuditAnswerResponseDto { @ApiProperty() auditId!:string; @ApiProperty() itemId!:string; @ApiProperty({enum:['compliant','non_compliant','not_applicable']}) result!:string; @ApiProperty({type:String,nullable:true}) note!:string|null; @ApiProperty({type:[String]}) evidenceIds!:string[]; @ApiProperty({format:'date-time'}) updatedAt!:Date; }
export class SopAuditResponseDto {
 @ApiProperty() id!:string; @ApiProperty() hotelId!:string; @ApiProperty() departmentId!:string; @ApiProperty() ownerId!:string;
 @ApiProperty() checklistId!:string; @ApiProperty({type:SopChecklistSnapshotDto}) checklistSnapshot!:SopChecklistSnapshotDto;
 @ApiProperty({enum:['in_progress','completed']}) status!:string; @ApiProperty({type:Number,nullable:true}) compliantCount!:number|null;
 @ApiProperty({type:Number,nullable:true}) noncompliantCount!:number|null; @ApiProperty({type:Number,nullable:true}) notApplicableCount!:number|null;
 @ApiProperty({type:String,nullable:true,description:'Stored decimal; null before completion or with no evaluated answers'}) compliancePercent!:string|null;
 @ApiProperty({type:String,nullable:true,format:'date-time'}) completedAt!:Date|null; @ApiProperty({format:'date-time'}) createdAt!:Date;
 @ApiProperty({format:'date-time'}) updatedAt!:Date; @ApiProperty() version!:number;
 @ApiPropertyOptional({type:[SopAuditAnswerResponseDto]}) answers?:SopAuditAnswerResponseDto[]; @ApiPropertyOptional({type:SopAuditSummaryDto}) summary?:SopAuditSummaryDto;
}
