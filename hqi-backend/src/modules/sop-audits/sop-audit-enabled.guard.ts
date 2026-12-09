import {CanActivate,ExecutionContext,Injectable} from '@nestjs/common';
import {ensureSopAuditEnabled} from './sop-test-checklist.provider';
@Injectable() export class SopAuditEnabledGuard implements CanActivate {canActivate(_context:ExecutionContext){ensureSopAuditEnabled();return true;}}
