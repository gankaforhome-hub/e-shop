import { ApiProperty } from '@nestjs/swagger';
import { E_StaffRole } from '@prisma/client';

export class AuditActor {
  @ApiProperty() id: string;
  @ApiProperty() email: string;
  @ApiProperty({ nullable: true }) name: string | null;
  @ApiProperty({ enum: E_StaffRole }) role: E_StaffRole;
}

export class AuditEntryResponse {
  @ApiProperty() id: string;
  @ApiProperty() createdAt: Date;
  @ApiProperty({ example: 'product.update' }) action: string;
  @ApiProperty({
    nullable: true,
    description: 'null: the system (a scheduled run) or an unknown email',
  })
  actorId: string | null;
  @ApiProperty({
    type: AuditActor,
    nullable: true,
    description: 'The staff account of actorId, when it exists',
  })
  actor: AuditActor | null;
  @ApiProperty({ nullable: true }) targetId: string | null;
  @ApiProperty({
    nullable: true,
    description: 'Today the address of the CMS server, not of the person',
  })
  ip: string | null;
  @ApiProperty({ nullable: true, type: Object }) meta: unknown;
}

export class AuditPage {
  @ApiProperty({ type: [AuditEntryResponse] }) items: AuditEntryResponse[];
  @ApiProperty() total: number;
  @ApiProperty() page: number;
  @ApiProperty() pageSize: number;
}
