import { DatabaseModule } from '@database/database.module';
import { Module } from '@nestjs/common';
import { SlugRedirectController } from './slug-redirect.controller';
import { SlugRedirectService } from './slug-redirect.service';

//COMMENT old slugs → current ones; writes are helpers called inside the owners' transactions
@Module({
  imports: [DatabaseModule],
  controllers: [SlugRedirectController],
  providers: [SlugRedirectService],
})
export class SlugRedirectModule {}
