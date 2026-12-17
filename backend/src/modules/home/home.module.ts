import { DatabaseModule } from '@database/database.module';
import { MediaModule } from '@modules/media/media.module';
import { RevalidationModule } from '@modules/revalidation/revalidation.module';
import { StaffModule } from '@modules/staff/staff.module';
import { Module } from '@nestjs/common';
import { AdminHomeController } from './admin-home.controller';
import { AdminHomeService } from './admin-home.service';
import { HomeRepository } from './home.repository';

//COMMENT the storefront reads the pins from GET /products (homePosition), so there is no public route
@Module({
  //COMMENT StaffModule provides StaffAccessService for StaffGuard
  imports: [DatabaseModule, MediaModule, StaffModule, RevalidationModule],
  controllers: [AdminHomeController],
  providers: [HomeRepository, AdminHomeService],
})
export class HomeModule {}
