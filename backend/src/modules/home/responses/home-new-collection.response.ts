import { BannerLinkTargetResponse } from '@modules/banner/responses/banner.response';
import { MediaResponse, PublicMediaResponse } from '@modules/media/responses';
import { ApiProperty } from '@nestjs/swagger';
import { E_Locale } from '@prisma/client';

export class HomeNewCollectionTextResponse {
  @ApiProperty({ enum: E_Locale, enumName: 'E_Locale' })
  languageCode: E_Locale;

  @ApiProperty({ type: String, nullable: true })
  subtitle: string | null;

  @ApiProperty({ type: String, nullable: true })
  teaser: string | null;
}

// An entry as the CMS edits it
export class AdminHomeNewCollectionResponse {
  @ApiProperty({ description: 'Entry id (uuid)' })
  id: string;

  @ApiProperty({ type: BannerLinkTargetResponse, nullable: true })
  collection: BannerLinkTargetResponse | null;

  @ApiProperty({ type: MediaResponse, nullable: true })
  leftImage: MediaResponse | null;

  @ApiProperty({ type: MediaResponse, nullable: true })
  rightImage: MediaResponse | null;

  @ApiProperty({ type: String, format: 'date', nullable: true })
  releaseDate: string | null;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty({
    description:
      'On the storefront now: switched on and its collection visible (else the static block)',
  })
  live: boolean;

  @ApiProperty({
    type: [HomeNewCollectionTextResponse],
    description: 'uk first',
  })
  translations: HomeNewCollectionTextResponse[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class HomeNewCollectionLinkResponse {
  @ApiProperty({ description: '/collection/<slug>' })
  slug: string;

  @ApiProperty({ description: 'Localized collection title' })
  title: string;
}

// The block as the storefront shows it
export class HomeNewCollectionResponse {
  @ApiProperty({ description: 'Localized line above the collection' })
  subtitle: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Label before the collection title',
  })
  teaser: string | null;

  @ApiProperty({ type: HomeNewCollectionLinkResponse })
  collection: HomeNewCollectionLinkResponse;

  @ApiProperty({ type: String, format: 'date', nullable: true })
  releaseDate: string | null;

  @ApiProperty({ type: PublicMediaResponse })
  leftImage: PublicMediaResponse;

  @ApiProperty({ type: PublicMediaResponse })
  rightImage: PublicMediaResponse;
}
