import { SetMetadata } from '@nestjs/common';
export const Public = () => SetMetadata('public', true);
export const AllowChange = () => SetMetadata('allowChange', true);
export const Require = (permission: string) => SetMetadata('permission', permission);
