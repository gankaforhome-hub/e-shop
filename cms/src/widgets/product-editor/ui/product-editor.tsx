'use client';

import { ProductForm, type ProductFormProps } from '@/features/product-editor';
import { MediaField } from '@/features/upload-media';

/** The product form with the image upload plugged in (features don't import each other). */
export function ProductEditor(props: Omit<ProductFormProps, 'ImageField'>) {
  return <ProductForm {...props} ImageField={MediaField} />;
}
