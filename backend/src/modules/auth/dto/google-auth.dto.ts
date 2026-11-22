import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { E_Locale } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';

//COMMENT the storefront forwards Google's authorization code and its own callback URL
export class GoogleSignInDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2048)
  @ApiProperty()
  code: string;

  @IsUrl({ require_tld: false, protocols: ['http', 'https'] })
  @MaxLength(2048)
  @ApiProperty({ example: 'http://localhost:3000/api/auth/google/callback' })
  redirectUri: string;

  //COMMENT the storefront page's language: a new account sends its emails in it
  @IsOptional()
  @IsEnum(E_Locale)
  @ApiPropertyOptional({ enum: E_Locale, example: E_Locale.uk })
  locale?: E_Locale;
}
