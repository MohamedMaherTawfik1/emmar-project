import 'reflect-metadata';
import {SopAuditsController} from '../sop-audits.controller';
import {GUARDS_METADATA} from '@nestjs/common/constants';
import {SopAuditEnabledGuard} from '../sop-audit-enabled.guard';
describe('SOP audit route permissions',()=>{it('installs the production feature gate for every route',()=>expect(Reflect.getMetadata(GUARDS_METADATA,SopAuditsController)).toContain(SopAuditEnabledGuard));it.each([['checklists','sop.audit.read'],['list','sop.audit.read'],['get','sop.audit.read'],['start','sop.audit.write'],['answer','sop.audit.write'],['complete','sop.audit.write'],['upload','sop.audit.write'],['download','sop.audit.read']] as const)('%s requires %s',(method,permission)=>expect(Reflect.getMetadata('permission',SopAuditsController.prototype[method])).toBe(permission));});
