import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  E_BannerLinkType,
  E_ConsentSource,
  E_ConsentType,
  E_Locale,
  PrismaClient,
} from '@prisma/client';
import { hash } from 'bcrypt';
import { TERMS_VERSION } from '../src/common/constants/terms.constants';
import { mediaKey } from '../src/modules/media/lib/media.util';
import { processImage } from '../src/modules/media/lib/process-image';
import { createSupabaseMediaStorage } from '../src/modules/media/storage/supabase-media.storage';
import { SEED_BANNERS } from './seed-data/banners';
import { SEED_CATEGORIES } from './seed-data/categories';
import { SEED_COLLECTIONS, SEED_SEASONS } from './seed-data/collections';
import { SEED_USERS } from './seed-data/users';

/**
 * Development data: seasons, collections with their covers, home hero banners, site categories with
 * their images and test accounts.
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
  const users = await seedUsers();

  const [seasons, collections, translations, banners, categories, media] =
    await Promise.all([
      prisma.season.count(),
      prisma.collection.count(),
      prisma.collectionTranslation.count(),
      prisma.banner.count(),
      prisma.category.count(),
      prisma.media.count(),
    ]);
  console.log(`
Seed finished.
  Seasons                  ${seasons}
  Collections              ${collections}
  Collection translations  ${translations}
  Banners                  ${banners}
  Categories               ${categories}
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
