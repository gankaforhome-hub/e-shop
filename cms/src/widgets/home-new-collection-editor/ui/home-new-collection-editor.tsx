'use client';

import {
  NewCollectionForm,
  type NewCollectionFormProps,
} from '@/features/home-new-collection';
import { MediaField } from '@/features/upload-media';

/** The "New collection" form with the image upload plugged in (features don't import each other). */
export function HomeNewCollectionEditor(
  props: Omit<NewCollectionFormProps, 'ImageField'>,
) {
  return <NewCollectionForm {...props} ImageField={MediaField} />;
}
