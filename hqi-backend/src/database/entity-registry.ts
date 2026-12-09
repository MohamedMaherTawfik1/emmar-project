import { Hotel } from '../modules/hotels/entities/hotel.entity';
import { Department } from '../modules/departments/entities/department.entity';
import { Role } from '../modules/roles/entities/role.entity';
import { Permission } from '../modules/permissions/entities/permission.entity';
import { RolePermission } from '../modules/permissions/entities/role-permission.entity';
import { User } from '../modules/users/entities/user.entity';
import { UserHotel } from '../modules/users/entities/user-hotel.entity';
import { Session } from '../modules/auth/entities/session.entity';
import { FileRecord } from '../modules/files/entities/file-record.entity';
import { AuditLog } from '../modules/audit-logs/entities/audit-log.entity';

import { Review } from '../modules/reviews/entities/review.entity';
import { ReviewEvent } from '../modules/reviews/entities/review-event.entity';

import { TrainingPlan } from '../modules/training-plan/entities/training-plan.entity';
import {TrainingReport} from '../modules/training-reports/entities/training-report.entity';
import {TrainingReportEvidence} from '../modules/training-reports/entities/training-report-evidence.entity';
import {SopAudit} from '../modules/sop-audits/entities/sop-audit.entity';
import {SopAuditAnswer} from '../modules/sop-audits/entities/sop-audit-answer.entity';
import {SopAuditEvidence} from '../modules/sop-audits/entities/sop-audit-evidence.entity';
export const entities = [Hotel, Department, Role, Permission, RolePermission, User, UserHotel, Session, FileRecord, AuditLog, Review, ReviewEvent, TrainingPlan, TrainingReport, TrainingReportEvidence, SopAudit, SopAuditAnswer, SopAuditEvidence];
