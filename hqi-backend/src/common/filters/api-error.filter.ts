import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
@Catch() export class ApiErrorFilter implements ExceptionFilter {
 catch(exception:unknown,host:ArgumentsHost) {const response=host.switchToHttp().getResponse(); const status=exception instanceof HttpException?exception.getStatus():HttpStatus.INTERNAL_SERVER_ERROR; const detail=exception instanceof HttpException?exception.getResponse():null; const message=typeof detail==='string'?detail:(detail && typeof detail==='object' && 'message' in detail ? (detail as any).message : 'Internal server error'); response.status(status).json({error:{code:status===500?'INTERNAL_ERROR':`HTTP_${status}`,message:status>=500?'Internal server error':message}}); }
}
