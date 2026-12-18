import {
  COMMERCE_PROVIDER,
  KEYCRM_API_KEY,
  KEYCRM_API_URL,
  KEYCRM_CHANNELS_FIELD,
  KEYCRM_COLLECTION_FIELD,
} from '@common/constants';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  COMMERCE_PROVIDER_TOKEN,
  type ICommerceProvider,
} from './commerce-provider.interface';
import { KeyCrmProvider } from './providers/keycrm.provider';

const KEYCRM_DEFAULT_URL = 'https://openapi.keycrm.app/v1';

//COMMENT `null` without COMMERCE_PROVIDER: the CRM features answer 503 and everything else works
@Module({
  providers: [
    {
      provide: COMMERCE_PROVIDER_TOKEN,
      inject: [ConfigService],
      useFactory: (config: ConfigService): ICommerceProvider | null => {
        switch (config.get<string>(COMMERCE_PROVIDER)) {
          case 'keycrm':
            return new KeyCrmProvider(
              config.getOrThrow<string>(KEYCRM_API_KEY),
              config.get<string>(KEYCRM_API_URL) || KEYCRM_DEFAULT_URL,
              config.get<string>(KEYCRM_COLLECTION_FIELD) || undefined,
              config.get<string>(KEYCRM_CHANNELS_FIELD) || undefined,
            );
          default:
            return null;
        }
      },
    },
  ],
  exports: [COMMERCE_PROVIDER_TOKEN],
})
export class CommerceModule {}
