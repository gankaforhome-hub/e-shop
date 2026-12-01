import { AuthAudience } from '@common/constants';
import { Audiences } from '@common/decorators';
import { TRANSLATE_THROTTLE } from '@config/throttler.config';
import { StaffGuard, StaffRoles } from '@modules/staff/guards/staff.guard';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { E_StaffRole } from '@prisma/client';
import {
  TranslateDto,
  TranslateResponse,
  TranslationStatusResponse,
} from './translation.dto';
import { TranslationService } from './translation.service';

@ApiTags('🌐 translation (CMS)')
@ApiBearerAuth()
@ApiForbiddenResponse({ description: 'Not an active staff member' })
@Audiences(AuthAudience.CMS)
@UseGuards(StaffGuard)
@StaffRoles(E_StaffRole.CATALOG_MANAGER, E_StaffRole.CONTENT_EDITOR)
@Controller('admin/translate')
export class TranslationController {
  constructor(private readonly service: TranslationService) {}

  @Get()
  @ApiOperation({ summary: 'Whether machine translation is set up' })
  @ApiOkResponse({ type: TranslationStatusResponse })
  status(): TranslationStatusResponse {
    const provider = this.service.provider;
    return { enabled: provider !== null, provider };
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @Throttle(TRANSLATE_THROTTLE)
  @ApiOperation({
    summary: 'Translate Ukrainian texts to English (a draft for the editor)',
  })
  @ApiOkResponse({ type: TranslateResponse })
  @ApiServiceUnavailableResponse({
    description: 'No translation key or the monthly quota is used up',
  })
  async translate(@Body() { texts }: TranslateDto): Promise<TranslateResponse> {
    return { texts: await this.service.translate(texts) };
  }
}
