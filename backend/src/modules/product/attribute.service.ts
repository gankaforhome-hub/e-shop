import { Injectable } from '@nestjs/common';
import { AttributeRepository } from './attribute.repository';
import { PublicAttributeResponse } from './attribute.responses';

/** The attribute dictionary for the storefront: filter groups, names, value labels, swatches. */
@Injectable()
export class AttributeService {
  constructor(private readonly repository: AttributeRepository) {}

  async findAll(): Promise<PublicAttributeResponse[]> {
    return (await this.repository.findPublic()).map(a => ({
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
        valueKey: v.valueKey,
        swatch: v.swatch,
        sortOrder: v.sortOrder,
        labels: v.translations.map(t => ({
          languageCode: t.languageCode,
          text: t.label,
        })),
      })),
      categories: a.categories.map(c => ({
        slug: c.category.slug,
        sortOrder: c.sortOrder,
      })),
    }));
  }
}
