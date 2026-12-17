import { MediaResponse } from '@modules/media/responses';
import {
  PRODUCT_AVAILABILITY,
  type ProductAvailability,
} from '@modules/product/lib/availability';
import { ApiProperty } from '@nestjs/swagger';

/** A product the editor can pin (picker row and preview card). */
export class HomeFeaturedProductResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({ type: String, nullable: true, description: 'uk title' })
  title: string | null;
  @ApiProperty({ type: String, nullable: true, description: 'First SKU' })
  sku: string | null;
  @ApiProperty({ type: MediaResponse, nullable: true })
  image: MediaResponse | null;
  @ApiProperty({
    description:
      'Shown on the storefront now (published for the site, category and collection visible, an active variant)',
  })
  visible: boolean;
  @ApiProperty({ description: 'Carries the NEW badge now' }) isNew: boolean;
  @ApiProperty({
    enum: PRODUCT_AVAILABILITY,
    description:
      'Active variants as the storefront sees them: one with stock left (in_stock), else one open for pre-order (pre_order), else out_of_stock',
  })
  availability: ProductAvailability;
  @ApiProperty({ type: Date, nullable: true }) publishedAt: Date | null;
}

export class HomeFeaturedResponse {
  @ApiProperty({ type: [String], description: 'Pinned products, in order' })
  productIds: string[];
  @ApiProperty({
    type: [HomeFeaturedProductResponse],
    description:
      'Every product that is not archived (plus pinned archived ones), in the storefront order',
  })
  products: HomeFeaturedProductResponse[];
}
