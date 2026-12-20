import { AuthAudience } from '@common/constants';
import { Audiences, CurrentUser } from '@common/decorators';
import {
  COMMERCE_PROVIDER_TOKEN,
  type ICommerceProvider,
} from '@modules/commerce/commerce-provider.interface';
import { StaffGuard, StaffRoles } from '@modules/staff/guards/staff.guard';
import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Ip,
  Post,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { E_StaffRole } from '@prisma/client';
import {
  CrmPushAllResponse,
  CrmRunResponse,
  CrmSyncStatusResponse,
} from './crm.responses';
import { CrmPushRepository } from './crm-push.repository';
import { CrmPushWorker } from './crm-push.worker';

const RUNS_SHOWN = 10;

@ApiTags('📦 products (CMS)')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Not an active staff member' })
@ApiServiceUnavailableResponse({ description: 'No CRM is configured' })
@Audiences(AuthAudience.CMS)
@UseGuards(StaffGuard)
@StaffRoles(E_StaffRole.CATALOG_MANAGER)
@Controller('admin/crm')
export class AdminCrmController {
  constructor(
    @Inject(COMMERCE_PROVIDER_TOKEN)
    private readonly provider: ICommerceProvider | null,
    private readonly repository: CrmPushRepository,
    private readonly worker: CrmPushWorker,
  ) {}

  @Get('sync')
  @ApiOperation({
    summary: 'Stock sync of the CRM: the last reconciliation runs',
  })
  @ApiOkResponse({ type: CrmSyncStatusResponse })
  async status(): Promise<CrmSyncStatusResponse> {
    const provider = this.requireProvider();
    const runs = await this.repository.findRuns(provider.name, RUNS_SHOWN);
    return {
      provider: provider.name,
      runs: runs.map((run): CrmRunResponse => ({
        id: run.id,
        startedAt: run.startedAt,
        finishedAt: run.finishedAt,
        checked: run.checked,
        changed: run.changed,
        repriced: run.repriced,
        // Prisma types Json loosely; only finishRun writes it, as [{ sku, issue }]
        errors: run.errors as unknown as CrmRunResponse['errors'],
      })),
    };
  }

  @Post('sync/reconcile')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Reconcile now',
    description:
      'Every CRM offer against the catalog (stock, prices changed in the CRM); runs in the background within seconds, unless one ran in the last 15 minutes. Normally it runs every night at 03:00 Kyiv time',
  })
  @ApiAcceptedResponse({ description: 'Queued' })
  async reconcile(
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<{ queued: true }> {
    this.requireProvider();
    this.worker.requestReconcile();
    await this.repository.recordAudit({
      actorId,
      action: 'crm.reconcile_request',
      ip,
    });
    return { queued: true };
  }

  @Post('sync/push-all')
  @ApiOperation({
    summary: 'Send the whole catalog to the CRM',
    description:
      'Queues every product the CRM does not have yet and every product whose last push failed (archived products and products without an active variant stay out). The worker sends them in batches: one SKU lookup, one id read-back and one price update per 20 products, about 2 requests per new card',
  })
  @ApiOkResponse({ type: CrmPushAllResponse })
  async pushAll(
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<CrmPushAllResponse> {
    const provider = this.requireProvider();
    const queued = await this.repository.armUnsynced(provider.name, {
      actorId,
      ip,
      action: 'product.crm_push_all',
    });
    return { queued };
  }

  private requireProvider(): ICommerceProvider {
    if (!this.provider) {
      throw new ServiceUnavailableException('No CRM is configured');
    }
    return this.provider;
  }
}
