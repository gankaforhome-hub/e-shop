import { DatabaseModule } from '@database/database.module';
import { StaffModule } from '@modules/staff/staff.module';
import { Module } from '@nestjs/common';
import { AdminCustomerController } from './admin-customer.controller';
import { AdminCustomerRepository } from './admin-customer.repository';
import { AdminCustomerService } from './admin-customer.service';

//COMMENT the CMS view of storefront customers; StaffModule provides StaffAccessService for StaffGuard
@Module({
  imports: [DatabaseModule, StaffModule],
  controllers: [AdminCustomerController],
  providers: [AdminCustomerRepository, AdminCustomerService],
})
export class AdminCustomerModule {}
