import * as migration_20260507_221443_initial from './20260507_221443_initial';
import * as migration_20260911_232810_blog_identity from './20260911_232810_blog_identity';
import * as migration_20260911_233519_media_storage from './20260911_233519_media_storage';

export const migrations = [
  {
    up: migration_20260507_221443_initial.up,
    down: migration_20260507_221443_initial.down,
    name: '20260507_221443_initial',
  },
  {
    up: migration_20260911_232810_blog_identity.up,
    down: migration_20260911_232810_blog_identity.down,
    name: '20260911_232810_blog_identity',
  },
  {
    up: migration_20260911_233519_media_storage.up,
    down: migration_20260911_233519_media_storage.down,
    name: '20260911_233519_media_storage'
  },
];
