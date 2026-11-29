import { isPrismaError } from '@common/utils';
import { storefrontTags } from '@modules/revalidation/revalidation.constants';
import { RevalidationService } from '@modules/revalidation/revalidation.service';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { E_AttributeLevel, E_AttributeType } from '@prisma/client';
import {
  AttributeOrderDto,
  AttributeValueOrderDto,
  CategoryAttributesDto,
  CreateAttributeDto,
  CreateAttributeValueDto,
  UpdateAttributeDto,
  UpdateAttributeValueDto,
} from './dto/attribute.dto';
import {
  type AdminAttributeRow,
  AttributeRepository,
} from './attribute.repository';
import { AttributeResponse } from './product.responses';

export interface IAttributeActor {
  actorId: string;
  ip: string;
}

const LIST_TYPES: E_AttributeType[] = [
  E_AttributeType.ENUM,
  E_AttributeType.MULTI_ENUM,
];
// What tells the SKUs of one product apart: one value each
const VARIANT_TYPES: E_AttributeType[] = [
  E_AttributeType.ENUM,
  E_AttributeType.NUMBER,
];

const usage = (row: {
  _count: { productValues: number; variantValues: number };
}) => row._count.productValues + row._count.variantValues;

const toValueData = (value: CreateAttributeValueDto) => ({
  valueKey: value.valueKey,
  swatch: value.swatch ?? null,
  labels: value.labels,
});

/** CMS management of the attribute dictionary (products-design.md §1, step 3b). */
@Injectable()
export class AdminAttributeService {
  constructor(
    private readonly repository: AttributeRepository,
    private readonly revalidation: RevalidationService,
  ) {}

  async findAll(): Promise<AttributeResponse[]> {
    return (await this.repository.findAll()).map(toResponse);
  }

  async findOne(key: string): Promise<AttributeResponse> {
    return toResponse(await this.getOrThrow(key));
  }

  async create(
    dto: CreateAttributeDto,
    actor: IAttributeActor,
  ): Promise<AttributeResponse> {
    const values = dto.values ?? [];
    if (dto.unit && dto.type !== E_AttributeType.NUMBER) {
      throw new BadRequestException('Only a NUMBER attribute has a unit');
    }
    if (values.length > 0 && !LIST_TYPES.includes(dto.type)) {
      throw new BadRequestException(
        'Only an ENUM / MULTI_ENUM attribute has values',
      );
    }
    if (
      dto.level === E_AttributeLevel.VARIANT &&
      !VARIANT_TYPES.includes(dto.type)
    ) {
      throw new BadRequestException('A variant attribute is ENUM or NUMBER');
    }
    if (await this.repository.findByKey(dto.key)) {
      throw new ConflictException('key is already taken');
    }

    await this.repository
      .create(
        {
          key: dto.key,
          type: dto.type,
          level: dto.level,
          unit: dto.unit ?? null,
          isFilterable: dto.isFilterable ?? true,
          names: dto.names,
          values: values.map(toValueData),
        },
        {
          ...actor,
          action: 'attribute.create',
          meta: { key: dto.key, type: dto.type, level: dto.level },
        },
      )
      .catch(error => rethrow(error));
    // Nothing on the site uses a new attribute until a category and a product do
    return this.findOne(dto.key);
  }

  async update(
    key: string,
    dto: UpdateAttributeDto,
    actor: IAttributeActor,
  ): Promise<AttributeResponse> {
    const current = await this.getOrThrow(key);
    if (dto.unit && current.type !== E_AttributeType.NUMBER) {
      throw new BadRequestException('Only a NUMBER attribute has a unit');
    }
    await this.repository.update(key, dto, {
      ...actor,
      action: 'attribute.update',
      meta: { key, fields: Object.keys(dto) },
    });
    this.notifyStorefront();
    return this.findOne(key);
  }

  async remove(key: string, actor: IAttributeActor): Promise<void> {
    const current = await this.getOrThrow(key);
    if (usage(current) > 0) {
      throw new ConflictException('The attribute is used by products');
    }
    await this.repository
      .delete(key, { ...actor, action: 'attribute.delete', meta: { key } })
      .catch(error => rethrow(error));
    this.notifyStorefront();
  }

  async reorder(
    dto: AttributeOrderDto,
    actor: IAttributeActor,
  ): Promise<AttributeResponse[]> {
    const all = await this.repository.findAll();
    assertSameSet(
      all.map(a => a.key),
      dto.keys,
      'keys must list every attribute once',
    );
    await this.repository.reorder(dto.keys, {
      ...actor,
      action: 'attribute.reorder',
    });
    this.notifyStorefront();
    return this.findAll();
  }

  async createValue(
    key: string,
    dto: CreateAttributeValueDto,
    actor: IAttributeActor,
  ): Promise<AttributeResponse> {
    const current = await this.getOrThrow(key);
    if (!LIST_TYPES.includes(current.type)) {
      throw new BadRequestException(
        'Only an ENUM / MULTI_ENUM attribute has values',
      );
    }
    if (current.values.some(v => v.valueKey === dto.valueKey)) {
      throw new ConflictException('valueKey is already taken');
    }
    await this.repository
      .createValue(key, toValueData(dto), {
        ...actor,
        action: 'attribute.value_create',
        meta: { key, valueKey: dto.valueKey },
      })
      .catch(error => rethrow(error));
    this.notifyStorefront();
    return this.findOne(key);
  }

  async updateValue(
    key: string,
    id: string,
    dto: UpdateAttributeValueDto,
    actor: IAttributeActor,
  ): Promise<AttributeResponse> {
    const value = this.getValue(await this.getOrThrow(key), id);
    await this.repository.updateValue(id, dto, {
      ...actor,
      action: 'attribute.value_update',
      meta: { key, valueKey: value.valueKey, fields: Object.keys(dto) },
    });
    this.notifyStorefront();
    return this.findOne(key);
  }

  async removeValue(
    key: string,
    id: string,
    actor: IAttributeActor,
  ): Promise<AttributeResponse> {
    const value = this.getValue(await this.getOrThrow(key), id);
    if (usage(value) > 0) {
      throw new ConflictException('The value is used by products');
    }
    await this.repository
      .deleteValue(id, {
        ...actor,
        action: 'attribute.value_delete',
        meta: { key, valueKey: value.valueKey },
      })
      .catch(error => rethrow(error));
    this.notifyStorefront();
    return this.findOne(key);
  }

  async reorderValues(
    key: string,
    dto: AttributeValueOrderDto,
    actor: IAttributeActor,
  ): Promise<AttributeResponse> {
    const current = await this.getOrThrow(key);
    assertSameSet(
      current.values.map(v => v.id),
      dto.ids,
      'ids must list every value of the attribute once',
    );
    await this.repository.reorderValues(dto.ids, {
      ...actor,
      action: 'attribute.value_reorder',
      meta: { key },
    });
    this.notifyStorefront();
    return this.findOne(key);
  }

  /** Replaces the attributes of a category; one that its products store can't go. */
  async setCategoryAttributes(
    categoryId: string,
    dto: CategoryAttributesDto,
    actor: IAttributeActor,
  ): Promise<AttributeResponse[]> {
    const category = await this.repository.findCategory(categoryId);
    if (!category) {
      throw new NotFoundException('Category not found');
    }
    const known = new Set((await this.repository.findAll()).map(a => a.key));
    const unknown = dto.keys.filter(key => !known.has(key));
    if (unknown.length > 0) {
      throw new BadRequestException(
        `Unknown attributes: ${unknown.join(', ')}`,
      );
    }
    const removed = category.attributes
      .map(a => a.attributeKey)
      .filter(key => !dto.keys.includes(key));
    const inUse = await this.repository.keysInUse(category.id, removed);
    if (inUse.length > 0) {
      throw new ConflictException(
        `Products of the category use: ${inUse.join(', ')}`,
      );
    }
    await this.repository.setCategoryAttributes(category.id, dto.keys, {
      ...actor,
      action: 'category.attributes',
      targetId: category.id,
      meta: { slug: category.slug, keys: dto.keys },
    });
    this.notifyStorefront();
    return this.findAll();
  }

  private async getOrThrow(key: string): Promise<AdminAttributeRow> {
    const row = await this.repository.findByKey(key);
    if (!row) throw new NotFoundException('Attribute not found');
    return row;
  }

  private getValue(attribute: AdminAttributeRow, id: string) {
    const value = attribute.values.find(v => v.id === id);
    if (!value) throw new NotFoundException('Attribute value not found');
    return value;
  }

  // Names, labels, filter groups and product option labels all come from the dictionary
  private notifyStorefront() {
    this.revalidation.notify([
      storefrontTags.attributes,
      storefrontTags.products,
    ]);
  }
}

function toResponse(a: AdminAttributeRow): AttributeResponse {
  return {
    key: a.key,
    type: a.type,
    level: a.level,
    unit: a.unit,
    isFilterable: a.isFilterable,
    sortOrder: a.sortOrder,
    names: a.translations.map(t => ({
      languageCode: t.languageCode,
      text: t.name,
    })),
    values: a.values.map(v => ({
      id: v.id,
      valueKey: v.valueKey,
      swatch: v.swatch,
      sortOrder: v.sortOrder,
      labels: v.translations.map(t => ({
        languageCode: t.languageCode,
        text: t.label,
      })),
      usageCount: usage(v),
    })),
    categories: a.categories,
    usageCount: usage(a),
  };
}

function assertSameSet(current: string[], sent: string[], message: string) {
  const sentSet = new Set(sent);
  if (
    sentSet.size !== sent.length ||
    current.length !== sent.length ||
    current.some(item => !sentSet.has(item))
  ) {
    throw new BadRequestException(message);
  }
}

//COMMENT the checks above lost a race with another request
function rethrow(error: unknown): never {
  if (isPrismaError(error, 'P2002')) {
    throw new ConflictException('key is already taken');
  }
  if (isPrismaError(error, 'P2003')) {
    throw new ConflictException('The attribute or value is used by products');
  }
  if (isPrismaError(error, 'P2025')) {
    throw new NotFoundException('Attribute not found');
  }
  throw error;
}
