import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/access.decorator';
@ApiTags('Health') @Controller('health') export class HealthController {
 @Public() @Get() @ApiOkResponse({description:'Process liveness only'}) check() {return {data:{status:'ok'}};}
}
