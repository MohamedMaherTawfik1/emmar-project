import { BadRequestException } from '@nestjs/common';
export function page(value:any) {const n=Number(value ?? 1); if (!Number.isInteger(n)||n<1||n>100000) throw new BadRequestException('Invalid page'); return n;}
