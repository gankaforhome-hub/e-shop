import { StaffModule } from '@modules/staff/staff.module';
import { Module } from '@nestjs/common';
import { TranslationController } from './translation.controller';
import { TranslationService } from './translation.service';

//COMMENT machine translation for the CMS editors (Azure Translator or DeepL); off without a key
@Module({
  //COMMENT StaffModule provides StaffAccessService for StaffGuard
  imports: [StaffModule],
  controllers: [TranslationController],
  providers: [TranslationService],
})
export class TranslationModule {}
