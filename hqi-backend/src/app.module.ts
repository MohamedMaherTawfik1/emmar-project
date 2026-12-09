import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { RolesModule } from './modules/roles/roles.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { HotelsModule } from './modules/hotels/hotels.module';
import { DepartmentsModule } from './modules/departments/departments.module';
import { FilesModule } from './modules/files/files.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { HealthModule } from './modules/health/health.module';
import { ComplaintsModule } from './modules/complaints/complaints.module';
import { InspectionsModule } from './modules/inspections/inspections.module';
import { CapaModule } from './modules/capa/capa.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { MetricsModule } from './modules/metrics/metrics.module';
import { TrainingPlanModule } from './modules/training-plan/training-plan.module';
import {TrainingReportsModule} from './modules/training-reports/training-reports.module';
import {SopAuditsModule} from './modules/sop-audits/sop-audits.module';
@Module({imports:[DatabaseModule,AuthModule,UsersModule,RolesModule,PermissionsModule,HotelsModule,DepartmentsModule,FilesModule,AuditLogsModule,HealthModule,ComplaintsModule,InspectionsModule,CapaModule,ReviewsModule,MetricsModule,NotificationsModule,TrainingPlanModule,TrainingReportsModule,SopAuditsModule]})
export class AppModule {}
