import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Require } from '../../common/decorators/access.decorator';
import { RolesService } from './roles.service';
@ApiBearerAuth() @ApiTags('Roles') @Controller('roles') export class RolesController {
 constructor(private readonly service:RolesService) {}
 @Get() @Require('roles.read') async list() {return this.service.list();}
}
