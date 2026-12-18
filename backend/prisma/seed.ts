import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  E_BannerLinkType,
  E_ConsentSource,
  E_ConsentType,
  E_Locale,
  E_ProductStatus,
  PrismaClient,
} from '@prisma/client';
import { hash } from 'bcrypt';
import { TERMS_VERSION } from '../src/common/constants/terms.constants';
import { mediaKey } from '../src/modules/media/lib/media.util';
import { processImage } from '../src/modules/media/lib/process-image';
import { proposeSku } from '../src/modules/product/lib/sku';
import { createSupabaseMediaStorage } from '../src/modules/media/storage/supabase-media.storage';
import {
  SEED_ATTRIBUTES,
  SEED_CATEGORY_ATTRIBUTES,
} from './seed-data/attributes';
import { SEED_BANNERS } from './seed-data/banners';
import { SEED_CATEGORIES } from './seed-data/categories';
import { SEED_COLLECTIONS, SEED_SEASONS } from './seed-data/collections';
import { SEED_PRODUCTS, type SeedAttributeValues } from './seed-data/products';
import { SEED_USERS } from './seed-data/users';

/**
 * Development data: seasons, collections with their covers, home hero banners, site categories with
 * their images, the attribute dictionary, products with their variants and test accounts.
 * Idempotent: rows are matched by slug / checksum / email, nothing missing from
 * seed-data is deleted. Seasons and collections are reset to the seed values;
 * media keeps its alt and focal point, existing accounts are left as they are.
 */

const FRONTEND_PUBLIC_DIR = join(__dirname, '../../frontend/public');
const WEBP = 'image/webp';
const BCRYPT_ROUNDS = 12;
const LOCALES = Object.values(E_Locale);

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set in backend/.env`);
  return value;
}

// Uploads every variant of each cover and banner image and returns Media ids by file path
async function seedMedia() {
  const storage = createSupabaseMediaStorage({
    url: requireEnv('SUPABASE_URL'),
    secretKey: requireEnv('SUPABASE_SECRET_KEY'),
    bucket: requireEnv('MEDIA_BUCKET'),
  });
  const files = [
    ...new Set([
      ...SEED_COLLECTIONS.map(c => c.coverImage),
      ...SEED_BANNERS.map(b => b.image),
      ...SEED_CATEGORIES.map(c => c.image),
      ...SEED_PRODUCTS.flatMap(p => p.media.map(m => m.file)),
    ]),
  ];
  const mediaIdByFile = new Map<string, string>();
  let uploadedFiles = 0;

  for (const file of files) {
    const image = await processImage(
      await readFile(join(FRONTEND_PUBLIC_DIR, file)),
    );
    const variants = await Promise.all(
      image.variants.map(async ({ width, height, buffer }) => {
        const key = mediaKey(image.checksum, width);
        await storage.put(key, buffer, WEBP);
        return { width, height, size: buffer.length, key };
      }),
    );
    uploadedFiles += variants.length;

    //COMMENT derived from the file and the processing settings, so refreshed on every run
    const processed = {
      width: image.width,
      height: image.height,
      sizeBytes: variants[variants.length - 1].size,
      variants,
      blurDataUrl: image.blurDataUrl,
    };
    const { id } = await prisma.media.upsert({
      where: { checksum: image.checksum },
      create: {
        checksum: image.checksum,
        originalName: basename(file),
        ...processed,
      },
      update: processed,
    });
    mediaIdByFile.set(file, id);
  }

  return { mediaIdByFile, uploadedFiles };
}

async function seedSeasons() {
  for (const { slug, sortOrder, labels } of SEED_SEASONS) {
    await prisma.season.upsert({
      where: { slug },
      create: { slug, sortOrder },
      update: { sortOrder },
    });
    for (const languageCode of LOCALES) {
      const label = labels[languageCode];
      await prisma.seasonTranslation.upsert({
        where: { seasonSlug_languageCode: { seasonSlug: slug, languageCode } },
        create: { seasonSlug: slug, languageCode, label },
        update: { label },
      });
    }
  }
}

async function seedCollections(mediaIdByFile: Map<string, string>) {
  for (const [index, collection] of SEED_COLLECTIONS.entries()) {
    const data = {
      sortOrder: index + 1,
      isActive: true,
      seasonSlug: collection.seasonSlug,
      coverImageId: mediaIdByFile.get(collection.coverImage),
    };
    const { id: collectionId } = await prisma.collection.upsert({
      where: { slug: collection.slug },
      create: { slug: collection.slug, ...data },
      update: data,
    });
    for (const languageCode of LOCALES) {
      const translation = collection.translations[languageCode];
      await prisma.collectionTranslation.upsert({
        where: { collectionId_languageCode: { collectionId, languageCode } },
        create: { collectionId, languageCode, ...translation },
        update: translation,
      });
    }
  }
}

// Matched by slug; the seed values win, a CRM link set in the CMS is kept
async function seedCategories(mediaIdByFile: Map<string, string>) {
  for (const [index, category] of SEED_CATEGORIES.entries()) {
    const data = {
      sortOrder: index + 1,
      isActive: true,
      imageId: mediaIdByFile.get(category.image),
    };
    const { id: categoryId } = await prisma.category.upsert({
      where: { slug: category.slug },
      create: { slug: category.slug, ...data },
      update: data,
    });
    for (const languageCode of LOCALES) {
      const translation = category.translations[languageCode];
      await prisma.categoryTranslation.upsert({
        where: { categoryId_languageCode: { categoryId, languageCode } },
        create: { categoryId, languageCode, ...translation },
        update: translation,
      });
    }
  }
}

// Matched by key; the seed values win, values and category links added in the CMS stay
async function seedAttributes() {
  for (const [index, attribute] of SEED_ATTRIBUTES.entries()) {
    const { key, names, values = [], ...fields } = attribute;
    const data = { ...fields, unit: fields.unit ?? null, sortOrder: index + 1 };
    await prisma.attribute.upsert({
      where: { key },
      create: { key, ...data },
      update: data,
    });
    for (const languageCode of LOCALES) {
      const name = names[languageCode];
      await prisma.attributeTranslation.upsert({
        where: {
          attributeKey_languageCode: { attributeKey: key, languageCode },
        },
        create: { attributeKey: key, languageCode, name },
        update: { name },
      });
    }
    for (const [order, value] of values.entries()) {
      const valueData = { swatch: value.swatch ?? null, sortOrder: order + 1 };
      const { id: valueId } = await prisma.attributeValue.upsert({
        where: {
          attributeKey_valueKey: { attributeKey: key, valueKey: value.key },
        },
        create: { attributeKey: key, valueKey: value.key, ...valueData },
        update: valueData,
      });
      for (const languageCode of LOCALES) {
        const label = value.labels[languageCode];
        await prisma.attributeValueTranslation.upsert({
          where: { valueId_languageCode: { valueId, languageCode } },
          create: { valueId, languageCode, label },
          update: { label },
        });
      }
    }
  }

  for (const [slug, keys] of Object.entries(SEED_CATEGORY_ATTRIBUTES)) {
    const category = await prisma.category.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!category) throw new Error(`Seed category ${slug} missing`);
    for (const [order, attributeKey] of keys.entries()) {
      await prisma.categoryAttribute.upsert({
        where: {
          categoryId_attributeKey: { categoryId: category.id, attributeKey },
        },
        create: { categoryId: category.id, attributeKey, sortOrder: order + 1 },
        update: { sortOrder: order + 1 },
      });
    }
  }
}

// Seed attribute values to rows; an unknown value fails the seed
async function toAttributeRows(values: SeedAttributeValues) {
  const rows: {
    attributeKey: string;
    valueId?: string;
    numberValue?: number;
    boolValue?: boolean;
  }[] = [];
  for (const [attributeKey, raw] of Object.entries(values)) {
    if (typeof raw === 'number') {
      rows.push({ attributeKey, numberValue: raw });
    } else if (typeof raw === 'boolean') {
      rows.push({ attributeKey, boolValue: raw });
    } else {
      for (const valueKey of Array.isArray(raw) ? raw : [raw]) {
        const { id } = await prisma.attributeValue.findUniqueOrThrow({
          where: { attributeKey_valueKey: { attributeKey, valueKey } },
          select: { id: true },
        });
        rows.push({ attributeKey, valueId: id });
      }
    }
  }
  return rows;
}

// Matched by slug, variants by SKU; the seed values win. A new product takes the next number of its
// collection; variants missing from the seed stay
// The next standard SKU of a product, like the API's ProductRepository.proposeSku
async function nextVariantSku(productId: string) {
  const product = await prisma.product.update({
    where: { id: productId },
    data: { variantSkuCounter: { increment: 1 } },
    select: {
      skuSequence: true,
      variantSkuCounter: true,
      collection: { select: { skuPrefix: true } },
      category: { select: { skuCode: true } },
    },
  });
  return proposeSku({
    collectionPrefix: product.collection.skuPrefix,
    categoryCode: product.category.skuCode,
    productNumber: product.skuSequence,
    variantNumber: product.variantSkuCounter,
  });
}

async function seedProducts(mediaIdByFile: Map<string, string>) {
  const mediaId = (file: string) => {
    const id = mediaIdByFile.get(file);
    if (!id) throw new Error(`Seed image ${file} missing`);
    return id;
  };
  const siteChannel = await prisma.salesChannel.findUniqueOrThrow({
    where: { key: 'site' },
    select: { id: true },
  });

  for (const product of SEED_PRODUCTS) {
    const [category, collection] = await Promise.all([
      prisma.category.findUniqueOrThrow({
        where: { slug: product.categorySlug },
        select: { id: true },
      }),
      prisma.collection.findUniqueOrThrow({
        where: { slug: product.collectionSlug },
        select: { id: true },
      }),
    ]);
    const data = {
      status: E_ProductStatus.PUBLISHED,
      categoryId: category.id,
      badges: product.badges,
      publishedAt: new Date(product.publishedAt),
    };
    const nextNumber = async () =>
      (
        await prisma.collection.update({
          where: { id: collection.id },
          data: { productSkuCounter: { increment: 1 } },
          select: { productSkuCounter: true },
        })
      ).productSkuCounter;

    const existing = await prisma.product.findUnique({
      where: { slug: product.slug },
      select: { id: true, collectionId: true },
    });
    const { id: productId } = existing
      ? await prisma.product.update({
          where: { id: existing.id },
          data: {
            ...data,
            ...(existing.collectionId !== collection.id && {
              collectionId: collection.id,
              skuSequence: await nextNumber(),
            }),
          },
        })
      : await prisma.product.create({
          data: {
            ...data,
            slug: product.slug,
            collectionId: collection.id,
            skuSequence: await nextNumber(),
            // Seed products follow the seed list (a new one after the others); existing ones keep the saved order
            sortOrder:
              ((await prisma.product.aggregate({ _max: { sortOrder: true } }))
                ._max.sortOrder ?? 0) + 1,
          },
        });

    // Seed products are on the site (the migration creates the site channel)
    await prisma.productSalesChannel.upsert({
      where: {
        productId_channelId: { productId, channelId: siteChannel.id },
      },
      create: { productId, channelId: siteChannel.id },
      update: {},
    });

    for (const languageCode of LOCALES) {
      const texts = product.translations[languageCode];
      await prisma.productTranslation.upsert({
        where: { productId_languageCode: { productId, languageCode } },
        create: { productId, languageCode, ...texts },
        update: texts,
      });
    }

    await prisma.productMedia.deleteMany({ where: { productId } });
    await prisma.productMedia.createMany({
      data: product.media.map((m, index) => ({
        productId,
        mediaId: mediaId(m.file),
        objectFit: m.objectFit,
        sortOrder: index,
      })),
    });

    await prisma.productAttributeValue.deleteMany({ where: { productId } });
    await prisma.productAttributeValue.createMany({
      data: (await toAttributeRows(product.attributes)).map(row => ({
        productId,
        ...row,
      })),
    });

    for (const [index, variant] of product.variants.entries()) {
      const { attributes, mediaFiles, ...fields } = variant;
      const variantData = {
        ...fields,
        productId,
        sortOrder: index,
        isActive: true,
      };
      // A variant is matched by its position and keeps its SKU; a new one gets the next standard SKU
      const existingVariant = await prisma.productVariant.findFirst({
        where: { productId, sortOrder: index },
        select: { id: true },
      });
      const { id: variantId } = existingVariant
        ? await prisma.productVariant.update({
            where: { id: existingVariant.id },
            data: variantData,
          })
        : await prisma.productVariant.create({
            data: { ...variantData, sku: await nextVariantSku(productId) },
          });
      await prisma.variantAttributeValue.deleteMany({ where: { variantId } });
      await prisma.variantAttributeValue.createMany({
        data: (await toAttributeRows(attributes)).map(row => ({
          variantId,
          ...row,
        })),
      });
      await prisma.variantMedia.deleteMany({ where: { variantId } });
      await prisma.variantMedia.createMany({
        data: mediaFiles.map((file, order) => ({
          variantId,
          mediaId: mediaId(file),
          sortOrder: order,
        })),
      });
    }
  }
}

// A banner is matched by its collection and image (it has no slug); the seed values win
async function seedBanners(mediaIdByFile: Map<string, string>) {
  for (const [index, banner] of SEED_BANNERS.entries()) {
    const collection = await prisma.collection.findUnique({
      where: { slug: banner.collectionSlug },
      select: { id: true },
    });
    const imageId = mediaIdByFile.get(banner.image);
    if (!collection || !imageId) {
      throw new Error(
        `Seed banner ${banner.collectionSlug}: collection or image missing`,
      );
    }

    const data = {
      linkType: E_BannerLinkType.COLLECTION,
      collectionId: collection.id,
      url: null,
      imageId,
      isActive: true,
      sortOrder: index + 1,
    };
    const existing = await prisma.banner.findFirst({
      where: { collectionId: collection.id, imageId },
      select: { id: true },
    });
    const { id: bannerId } = existing
      ? await prisma.banner.update({ where: { id: existing.id }, data })
      : await prisma.banner.create({ data });

    for (const languageCode of LOCALES) {
      const texts = { subtitle: banner.subtitles[languageCode] };
      await prisma.bannerTranslation.upsert({
        where: { bannerId_languageCode: { bannerId, languageCode } },
        create: { bannerId, languageCode, ...texts },
        update: texts,
      });
    }
  }
}

// Returns the number of accounts processed, or the reason they were skipped
async function seedUsers(): Promise<number | string> {
  if (process.env.NODE_ENV === 'production') {
    return 'skipped: NODE_ENV is production';
  }
  const password = process.env.SEED_USER_PASSWORD;
  if (!password) return 'skipped: set SEED_USER_PASSWORD in backend/.env';
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new Error('SEED_USER_PASSWORD must be 8 characters to 72 bytes');
  }

  const passwordHash = await hash(password, BCRYPT_ROUNDS);
  const now = new Date();

  for (const { email, name, role } of SEED_USERS) {
    //COMMENT update: {} keeps a changed password, name or role on later runs
    if (role) {
      await prisma.staffUser.upsert({
        where: { email },
        create: {
          email,
          name,
          role,
          password: passwordHash,
          emailVerifiedAt: now,
        },
        update: {},
      });
      continue;
    }
    const [firstName = name, ...rest] = name.split(' ');
    await prisma.customer.upsert({
      where: { email },
      create: {
        email,
        firstName,
        lastName: rest.join(' ') || null,
        password: passwordHash,
        emailVerifiedAt: now,
        consents: {
          create: [E_ConsentType.TERMS, E_ConsentType.PRIVACY].map(type => ({
            type,
            granted: true,
            version: TERMS_VERSION,
            source: E_ConsentSource.SIGN_UP,
          })),
        },
      },
      update: {},
    });
  }

  return SEED_USERS.length;
}

async function main() {
  const { mediaIdByFile, uploadedFiles } = await seedMedia();
  await seedSeasons();
  await seedCollections(mediaIdByFile);
  await seedBanners(mediaIdByFile);
  await seedCategories(mediaIdByFile);
  await seedAttributes();
  await seedProducts(mediaIdByFile);
  const users = await seedUsers();

  const [
    seasons,
    collections,
    translations,
    banners,
    categories,
    attributes,
    products,
    variants,
    media,
  ] = await Promise.all([
    prisma.season.count(),
    prisma.collection.count(),
    prisma.collectionTranslation.count(),
    prisma.banner.count(),
    prisma.category.count(),
    prisma.attribute.count(),
    prisma.product.count(),
    prisma.productVariant.count(),
    prisma.media.count(),
  ]);
  console.log(`
Seed finished.
  Seasons                  ${seasons}
  Collections              ${collections}
  Collection translations  ${translations}
  Banners                  ${banners}
  Categories               ${categories}
  Attributes               ${attributes}
  Products                 ${products}
  Variants                 ${variants}
  Media                    ${media}
  Files uploaded           ${uploadedFiles}
  Dev accounts             ${users}
`);
}

main()
  .catch(e => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
