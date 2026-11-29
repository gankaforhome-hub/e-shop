import { type Prisma } from '@prisma/client';
import { type AttributeValueResponse } from '../product.responses';

/** A stored attribute row of a product or a variant, with its list value. */
export type StoredValue = {
  attributeKey: string;
  valueId: string | null;
  numberValue: Prisma.Decimal | null;
  boolValue: boolean | null;
  value: { valueKey: string } | null;
};

//COMMENT stored rows → one item per attribute (list values grouped), in key order
export function toAttributeResponses(
  rows: readonly StoredValue[],
): AttributeValueResponse[] {
  const byKey = new Map<string, AttributeValueResponse>();
  for (const row of rows) {
    const item = byKey.get(row.attributeKey) ?? { key: row.attributeKey };
    if (row.value) {
      item.valueKeys = [...(item.valueKeys ?? []), row.value.valueKey];
    } else if (row.numberValue !== null) {
      item.number = row.numberValue.toNumber();
    } else if (row.boolValue !== null) {
      item.flag = row.boolValue;
    }
    byKey.set(row.attributeKey, item);
  }
  return [...byKey.values()];
}
