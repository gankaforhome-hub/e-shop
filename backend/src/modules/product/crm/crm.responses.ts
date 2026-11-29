import { ApiProperty } from '@nestjs/swagger';

export class CrmRunIssueResponse {
  @ApiProperty() sku: string;
  @ApiProperty({
    enum: ['unknown', 'archived', 'missing'],
    description:
      'unknown: the CRM has an offer the CMS lacks; archived: a linked offer is archived in the CRM; missing: a linked offer is gone from the CRM',
  })
  issue: 'unknown' | 'archived' | 'missing';
}

export class CrmRunResponse {
  @ApiProperty({ format: 'uuid' }) id: string;
  @ApiProperty() startedAt: Date;
  @ApiProperty({
    type: Date,
    nullable: true,
    description: 'null: still running',
  })
  finishedAt: Date | null;
  @ApiProperty({ description: 'CRM offers read' }) checked: number;
  @ApiProperty({ description: 'Stock rows changed' }) changed: number;
  @ApiProperty({ description: 'CRM prices sent back to the CMS price' })
  repriced: number;
  @ApiProperty({ type: [CrmRunIssueResponse], description: 'The first 100' })
  errors: CrmRunIssueResponse[];
}

export class CrmSyncStatusResponse {
  @ApiProperty({ example: 'keycrm' }) provider: string;
  @ApiProperty({ type: [CrmRunResponse], description: 'Latest first' })
  runs: CrmRunResponse[];
}

export class CrmPushAllResponse {
  @ApiProperty({ description: 'Products queued for the CRM' }) queued: number;
}
