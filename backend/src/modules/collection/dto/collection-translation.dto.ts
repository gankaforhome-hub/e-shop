import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { E_Locale } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateBy,
  type ValidationArguments,
} from 'class-validator';

/**
 * Text limits of a collection, fitted to the storefront layout (mirrored in the CMS form).
 * The description sits next to the square cover on the collection page and must not grow
 * taller than it on screens from 1536 px (measured at ~1700 px, the tightest of them, with
 * 3 paragraphs). Its length limit is per language: English text is narrower.
 */
export const COLLECTION_TEXT_LIMITS = {
  title: 40,
  shortDescription: 160,
  description: { uk: 790, en: 870 },
  descriptionParagraphs: 3,
  metaTitle: 60,
  metaDescription: 160,
} as const;

// Paragraphs are split by a blank line ("\n\n"), as the storefront does: at most two splits
const AT_MOST_THREE_PARAGRAPHS = /^(?![\s\S]*\n\n[\s\S]*\n\n[\s\S]*\n\n)/;

const DESCRIPTION_LIMIT_TEXT = `at most ${COLLECTION_TEXT_LIMITS.description.uk} (uk) / ${COLLECTION_TEXT_LIMITS.description.en} (en) characters`;

const fitsDescriptionLimit = (
  text: unknown,
  { object }: ValidationArguments,
) => {
  const { languageCode } = object as CollectionTranslationDto;
  const limit: number | undefined =
    COLLECTION_TEXT_LIMITS.description[languageCode];
  return (
    typeof text === 'string' && limit !== undefined && text.length <= limit
  );
};

// A full translation: on PATCH it replaces that language's row as a whole
export class CollectionTranslationDto {
  @ApiProperty({
    description: 'Language of this translation',
    enum: E_Locale,
    enumName: 'E_Locale',
  })
  @IsEnum(E_Locale)
  languageCode: E_Locale;

  @ApiProperty({
    description: 'Title',
    maxLength: COLLECTION_TEXT_LIMITS.title,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(COLLECTION_TEXT_LIMITS.title)
  title: string;

  @ApiProperty({
    description: 'Text for cards',
    maxLength: COLLECTION_TEXT_LIMITS.shortDescription,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(COLLECTION_TEXT_LIMITS.shortDescription)
  shortDescription: string;

  @ApiProperty({
    description: `Full description; blank lines split paragraphs (at most ${COLLECTION_TEXT_LIMITS.descriptionParagraphs}), ${DESCRIPTION_LIMIT_TEXT}`,
  })
  @IsString()
  @IsNotEmpty()
  @ValidateBy({
    name: 'fitsDescriptionLimit',
    validator: {
      validate: fitsDescriptionLimit,
      defaultMessage: () =>
        `description is too long: ${DESCRIPTION_LIMIT_TEXT}`,
    },
  })
  @Matches(AT_MOST_THREE_PARAGRAPHS, {
    message: `description must have at most ${COLLECTION_TEXT_LIMITS.descriptionParagraphs} paragraphs`,
  })
  description: string;

  @ApiPropertyOptional({
    description: 'Meta title; the title is used when empty',
    type: String,
    nullable: true,
    maxLength: COLLECTION_TEXT_LIMITS.metaTitle,
  })
  @IsOptional()
  @IsString()
  @MaxLength(COLLECTION_TEXT_LIMITS.metaTitle)
  metaTitle?: string | null;

  @ApiPropertyOptional({
    description: 'Meta description; the short description is used when empty',
    type: String,
    nullable: true,
    maxLength: COLLECTION_TEXT_LIMITS.metaDescription,
  })
  @IsOptional()
  @IsString()
  @MaxLength(COLLECTION_TEXT_LIMITS.metaDescription)
  metaDescription?: string | null;
}
