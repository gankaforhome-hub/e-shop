import { MediaService } from '@modules/media/media.service';
import { Injectable } from '@nestjs/common';
import { E_Locale } from '@prisma/client';
import { CategoryRepository, type PublicCategory } from './category.repository';
import { CategoryResponse } from './category.responses';

const FALLBACK_LOCALE = E_Locale.uk;

/** Active categories for the storefront, in one language with the uk fallback. */
@Injectable()
export class CategoryService {
  constructor(
    private readonly repository: CategoryRepository,
    private readonly mediaService: MediaService,
  ) {}

  async findAll(lang: E_Locale): Promise<CategoryResponse[]> {
    const categories = await this.repository.findActive([
      ...new Set([lang, FALLBACK_LOCALE]),
    ]);
    return categories.flatMap(
      category => this.toResponse(category, lang) ?? [],
    );
  }

  //COMMENT null without a text in either language: the category can't be shown
  private toResponse(
    category: PublicCategory,
    lang: E_Locale,
  ): CategoryResponse | null {
    const translation =
      category.translations.find(t => t.languageCode === lang) ??
      category.translations.find(t => t.languageCode === FALLBACK_LOCALE);
    if (!translation) return null;

    const { title, description } = translation;
    return {
      id: category.id,
      slug: category.slug,
      sortOrder: category.sortOrder,
      title,
      description,
      image: category.image && {
        ...this.mediaService.toPublicResponse(category.image, title),
        // The alt of this language first, then the media's own, then the title
        alt: translation.imageAlt ?? category.image.alt ?? title,
      },
      care: translation.care,
      metaTitle: translation.metaTitle ?? title,
      metaDescription: translation.metaDescription ?? description,
    };
  }
}
