import { KEYCRM_WEBHOOK_SECRET } from '@common/constants';
import { SkipAuth } from '@common/decorators';
import {
  COMMERCE_PROVIDER_TOKEN,
  type ICommerceProvider,
} from '@modules/commerce/commerce-provider.interface';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Param,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiExcludeController } from '@nestjs/swagger';
import { createHash, timingSafeEqual } from 'node:crypto';
import { CrmStockService } from './crm-stock.service';

const digest = (text: string) => createHash('sha256').update(text).digest();

/**
 * Stock webhook of the CRM (commerce-integration.md §6.1): `POST
 * /api/commerce/webhooks/<provider>/<secret>`. KeyCRM signs nothing, so the secret sits in the path
 * (constant-time compare). The body is a signal only: the named SKUs are queued and their stock is
 * read from the CRM again, nothing in the body is stored. A wrong provider or secret is a plain 404.
 */
@ApiExcludeController()
@SkipAuth()
@Controller('commerce/webhooks')
export class CommerceWebhookController {
  private readonly secret: Buffer | null;

  constructor(
    @Inject(COMMERCE_PROVIDER_TOKEN)
    private readonly provider: ICommerceProvider | null,
    private readonly stockService: CrmStockService,
    config: ConfigService,
  ) {
    const secret = config.get<string>(KEYCRM_WEBHOOK_SECRET);
    this.secret = secret ? digest(secret) : null;
  }

  @Post(':provider/:secret')
  @HttpCode(HttpStatus.OK)
  async stock(
    @Param('provider') provider: string,
    @Param('secret') secret: string,
    @Body() body: unknown,
  ): Promise<{ ok: true }> {
    if (
      !this.provider ||
      !this.secret ||
      provider !== this.provider.name ||
      !timingSafeEqual(digest(secret), this.secret)
    ) {
      throw new NotFoundException();
    }
    await this.stockService.signal(
      this.provider,
      this.provider.parseStockWebhook(body),
    );
    return { ok: true };
  }
}
