import { ApiProperty } from '@nestjs/swagger';

/** A channel as products carry it. */
export class SalesChannelRefResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty({
    type: String,
    nullable: true,
    description:
      "'site': the storefront channel (can't be deleted); null: any other",
  })
  key: string | null;
  @ApiProperty({ example: 'Instagram' }) name: string;
}

export class AdminSalesChannelResponse extends SalesChannelRefResponse {
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'A comment for the team; CMS only',
  })
  description: string | null;

  @ApiProperty({ description: 'Position in the CMS lists, ascending' })
  sortOrder: number;

  @ApiProperty({
    description:
      'Products in this channel; only an unused channel can be deleted',
  })
  productCount: number;

  @ApiProperty({
    type: Boolean,
    nullable: true,
    description:
      "The CRM's channels list field has this name; null: no CRM, the field takes any text or the CRM can't be read",
  })
  inCrm: boolean | null;

  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}
