import { DatabaseModule } from '@database/database.module';
import { CommerceModule } from '@modules/commerce/commerce.module';
import { MediaModule } from '@modules/media/media.module';
import { RevalidationModule } from '@modules/revalidation/revalidation.module';
import { StaffModule } from '@modules/staff/staff.module';
import { Module } from '@nestjs/common';
import { AdminCategoryController } from './admin-category.controller';
import { AdminCategoryService } from './admin-category.service';
import { CategoryController } from './category.controller';
import { CategoryRepository } from './category.repository';
import { CategoryService } from './category.service';

//COMMENT site categories; CommerceModule gives the CRM behind the import (or null)
@Module({
  imports: [
    DatabaseModule,
    MediaModule,
    StaffModule,
    RevalidationModule,
    CommerceModule,
  ],
  controllers: [CategoryController, AdminCategoryController],
  providers: [CategoryRepository, CategoryService, AdminCategoryService],
  // The product CRM push links a product's category first
  exports: [AdminCategoryService],
})
export class CategoryModule {}
