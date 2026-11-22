'use client';

import {
  CategoryForm,
  type CategoryFormProps,
} from '@/features/category-editor';
import { MediaField } from '@/features/upload-media';

/** The category form with the image upload plugged in (features don't import each other). */
export function CategoryEditor(props: Omit<CategoryFormProps, 'ImageField'>) {
  return <CategoryForm {...props} ImageField={MediaField} />;
}
