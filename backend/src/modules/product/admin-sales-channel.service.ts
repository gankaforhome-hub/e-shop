import { isPrismaError } from '@common/utils';
import {
  COMMERCE_PROVIDER_TOKEN,
  type ICommerceProvider,
} from '@modules/commerce/commerce-provider.interface';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { type IProductActor } from './admin-product.service';
import { SalesChannelDto, SalesChannelOrderDto } from './dto/sales-channel.dto';
import {
  type AdminSalesChannel,
  SalesChannelRepository,
} from './sales-channel.repository';
import { AdminSalesChannelResponse } from './sales-channel.responses';

const NAME_TAKEN = 'name is already taken';

//COMMENT channels never reach the storefront, so nothing is revalidated. A rename reaches the CRM
//COMMENT with the next push of each product (like a collection rename)
@Injectable()
export class AdminSalesChannelService {
  private readonly logger = new Logger(AdminSalesChannelService.name);

  constructor(
    private readonly repository: SalesChannelRepository,
    @Inject(COMMERCE_PROVIDER_TOKEN)
    private readonly provider: ICommerceProvider | null,
  ) {}

  async findAll(): Promise<AdminSalesChannelResponse[]> {
    const [channels, options] = await Promise.all([
      this.repository.findAll(),
      this.crmOptions(),
    ]);
    return channels.map(channel => ({
      ...toResponse(channel),
      inCrm: options ? options.has(normalizeName(channel.name)) : null,
    }));
  }

  private async respond(
    channel: AdminSalesChannel,
  ): Promise<AdminSalesChannelResponse> {
    const options = await this.crmOptions();
    return {
      ...toResponse(channel),
      inCrm: options ? options.has(normalizeName(channel.name)) : null,
    };
  }

  //COMMENT the CRM's channels field options; null without a CRM, without a list field or when the
  //COMMENT CRM can't be read (the page still works, only the hint is missing)
  private async crmOptions(): Promise<Set<string> | null> {
    if (!this.provider) return null;
    try {
      const options = await this.provider.listChannelOptions();
      return options && new Set(options.map(normalizeName));
    } catch (error) {
      this.logger.warn(`CRM channel options not read: ${String(error)}`);
      return null;
    }
  }

  async create(
    { name, description }: SalesChannelDto,
    actor: IProductActor,
  ): Promise<AdminSalesChannelResponse> {
    if (await this.repository.nameTaken(name)) {
      throw new ConflictException(NAME_TAKEN);
    }
    const id = await this.repository
      .create(
        { name, description: description || null },
        {
          ...actor,
          action: 'sales_channel.create',
          meta: { name },
        },
      )
      .catch(error => this.rethrow(error));
    return this.respond(await this.getOrThrow(id));
  }

  async update(
    id: string,
    { name, description }: SalesChannelDto,
    actor: IProductActor,
  ): Promise<AdminSalesChannelResponse> {
    const channel = await this.getOrThrow(id);
    if (await this.repository.nameTaken(name, id)) {
      throw new ConflictException(NAME_TAKEN);
    }
    await this.repository
      .update(
        id,
        { name, description: description || null },
        {
          ...actor,
          action: 'sales_channel.update',
          targetId: id,
          meta: { from: channel.name, to: name },
        },
      )
      .catch(error => this.rethrow(error));
    return this.respond(await this.getOrThrow(id));
  }

  //COMMENT the whole list in its new order: a stale list is refused instead of leaving gaps
  async setOrder(
    { ids }: SalesChannelOrderDto,
    actor: IProductActor,
  ): Promise<void> {
    const total = await this.repository.countAll();
    if (
      ids.length !== total ||
      (await this.repository.countByIds(ids)) !== total
    ) {
      throw new BadRequestException('ids must list every channel exactly once');
    }
    await this.repository.setOrder(ids, {
      ...actor,
      action: 'sales_channel.reorder',
      meta: { ids },
    });
  }

  //COMMENT a channel in use is not removed: its products would silently lose it
  async remove(id: string, actor: IProductActor): Promise<void> {
    const channel = await this.getOrThrow(id);
    if (channel.key) {
      throw new ConflictException('The site channel can not be deleted');
    }
    if (channel._count.products > 0) {
      throw new ConflictException(
        `The channel has ${channel._count.products} product(s)`,
      );
    }
    await this.repository
      .delete(id, {
        ...actor,
        action: 'sales_channel.delete',
        targetId: id,
        meta: { name: channel.name },
      })
      .catch(error => this.rethrow(error));
  }

  private async getOrThrow(id: string): Promise<AdminSalesChannel> {
    const channel = await this.repository.findById(id);
    if (!channel) throw new NotFoundException('Sales channel not found');
    return channel;
  }

  //COMMENT the same checks lost a race with another request
  private rethrow(error: unknown): never {
    if (isPrismaError(error, 'P2002')) {
      throw new ConflictException(NAME_TAKEN);
    }
    if (isPrismaError(error, 'P2003')) {
      throw new ConflictException('The channel has products');
    }
    if (isPrismaError(error, 'P2025')) {
      throw new NotFoundException('Sales channel not found');
    }
    throw error;
  }
}

//COMMENT the same comparison as the CRM adapter: case and spacing ignored
const normalizeName = (name: string) =>
  name.trim().replace(/\s+/g, ' ').toLowerCase();

function toResponse(
  channel: AdminSalesChannel,
): Omit<AdminSalesChannelResponse, 'inCrm'> {
  return {
    id: channel.id,
    key: channel.key,
    name: channel.name,
    description: channel.description,
    sortOrder: channel.sortOrder,
    productCount: channel._count.products,
    createdAt: channel.createdAt,
    updatedAt: channel.updatedAt,
  };
}
