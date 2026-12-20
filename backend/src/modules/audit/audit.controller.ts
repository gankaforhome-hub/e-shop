import { AuthAudience } from '@common/constants';
import { Audiences, CurrentUser } from '@common/decorators';
import { RootGuard } from '@modules/staff/guards/root.guard';
import { Controller, Get, Ip, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AuditListQueryDto } from './audit.dto';
import { AuditPage } from './audit.response';
import { AuditService } from './audit.service';

//COMMENT root only, the same check as /admin/staff/* (ROOT role + ROOT_USER_IDS + a root key session)
@ApiTags('🛡️ audit log (root)')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Not a confirmed root session' })
@Audiences(AuthAudience.CMS)
@UseGuards(RootGuard)
@Controller('admin/audit')
export class AuditController {
  constructor(private readonly service: AuditService) {}

  @Get()
  @ApiOperation({
    summary: 'The audit log, newest first',
    description:
      'Page 1 of every request is itself written to the log (audit.viewed).',
  })
  @ApiOkResponse({ type: AuditPage })
  list(
    @Query() query: AuditListQueryDto,
    @CurrentUser('id') actorId: string,
    @Ip() ip: string,
  ): Promise<AuditPage> {
    return this.service.list(query, actorId, ip);
  }
}
