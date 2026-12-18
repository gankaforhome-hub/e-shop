import { DatabaseModule } from '@database/database.module';
import { CategoryModule } from '@modules/category/category.module';
import { CommerceModule } from '@modules/commerce/commerce.module';
import { MediaModule } from '@modules/media/media.module';
import { RevalidationModule } from '@modules/revalidation/revalidation.module';
import { StaffModule } from '@modules/staff/staff.module';
import { Module } from '@nestjs/common';
import { AdminAttributeController } from './admin-attribute.controller';
import { AdminAttributeService } from './admin-attribute.service';
import { AttributeController } from './attribute.controller';
import { AttributeRepository } from './attribute.repository';
import { AttributeService } from './attribute.service';
import { AdminProductController } from './admin-product.controller';
import { AdminProductService } from './admin-product.service';
import { AdminSalesChannelController } from './admin-sales-channel.controller';
import { AdminSalesChannelService } from './admin-sales-channel.service';
import { SalesChannelRepository } from './sales-channel.repository';
import { ProductController } from './product.controller';
import { ProductRepository } from './product.repository';
import { ProductService } from './product.service';
import { AdminCrmController } from './crm/admin-crm.controller';
import { CommerceWebhookController } from './crm/commerce-webhook.controller';
import { CrmPushRepository } from './crm/crm-push.repository';
import { CrmPushService } from './crm/crm-push.service';
import { CrmPushWorker } from './crm/crm-push.worker';
import { CrmStockService } from './crm/crm-stock.service';

//COMMENT products, variants and the attribute dictionary (products-design.md); public GET /products and GET /attributes for the storefront
@Module({
  imports: [
    DatabaseModule,
    MediaModule,
    StaffModule,
    RevalidationModule,
    CommerceModule,
    CategoryModule,
  ],
  controllers: [
    ProductController,
    AttributeController,
    AdminProductController,
    AdminAttributeController,
    AdminSalesChannelController,
    AdminCrmController,
    CommerceWebhookController,
  ],
  providers: [
    ProductRepository,
    ProductService,
    AdminProductService,
    AttributeRepository,
    AttributeService,
    AdminAttributeService,
    SalesChannelRepository,
    AdminSalesChannelService,
    CrmPushRepository,
    CrmPushService,
    CrmPushWorker,
    CrmStockService,
  ],
})
export class ProductModule {}
