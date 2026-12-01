import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsString,
  MaxLength,
} from 'class-validator';

//COMMENT a product's texts: title, description, characteristics (≤ 30 rows × 2), meta
export const MAX_TRANSLATE_TEXTS = 70;

export class TranslateDto {
  @ApiProperty({
    type: [String],
    description: 'Ukrainian texts; the answer keeps their order',
    maxItems: MAX_TRANSLATE_TEXTS,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_TRANSLATE_TEXTS)
  @IsString({ each: true })
  @MaxLength(5000, { each: true })
  texts: string[];
}

export class TranslateResponse {
  @ApiProperty({ type: [String], description: 'English, same order' })
  texts: string[];
}

export class TranslationStatusResponse {
  @ApiProperty({ description: 'A translation key is set' })
  enabled: boolean;

  @ApiProperty({ enum: ['azure', 'deepl'], nullable: true, type: String })
  provider: 'azure' | 'deepl' | null;
}
