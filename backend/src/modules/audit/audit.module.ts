import { DatabaseModule } from '@database/database.module';
import { StaffModule } from '@modules/staff/staff.module';
import { Module } from '@nestjs/common';
import { AuditController } from './audit.controller';
import { AuditRepository } from './audit.repository';
import { AuditRetentionService } from './audit-retention.service';
import { AuditService } from './audit.service';

//COMMENT reading and purging the audit log; every module still writes its own entries
//COMMENT (in the same transaction as the change). StaffModule provides StaffAccessService for RootGuard
@Module({
  imports: [DatabaseModule, StaffModule],
  controllers: [AuditController],
  providers: [AuditRepository, AuditService, AuditRetentionService],
})
export class AuditModule {}
