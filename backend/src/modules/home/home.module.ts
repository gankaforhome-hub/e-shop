import { DatabaseModule } from '@database/database.module';
import { MediaModule } from '@modules/media/media.module';
import { RevalidationModule } from '@modules/revalidation/revalidation.module';
import { StaffModule } from '@modules/staff/staff.module';
import { Module } from '@nestjs/common';
import { AdminHomeController } from './admin-home.controller';
import { AdminHomeService } from './admin-home.service';
import { HomeNewCollectionService } from './home-new-collection.service';
import { HomeController } from './home.controller';
import { HomeRepository } from './home.repository';

//COMMENT the storefront reads the "Recommended" pins from GET /products (homePosition) and the
//"New collection" block from GET /home/new-collection
@Module({
  //COMMENT StaffModule provides StaffAccessService for StaffGuard
  imports: [DatabaseModule, MediaModule, StaffModule, RevalidationModule],
  controllers: [HomeController, AdminHomeController],
  providers: [HomeRepository, AdminHomeService, HomeNewCollectionService],
})
export class HomeModule {}
