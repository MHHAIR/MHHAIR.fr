import path from "path";
import { fileURLToPath } from "url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { s3Storage } from "@payloadcms/storage-s3";
import { attachDatabasePool } from "@vercel/functions";
import { fr } from "payload/i18n/fr";
import { buildConfig } from "payload";
import sharp from "sharp";
import { Courses } from "./collections/Courses";
import { Enrollments } from "./collections/Enrollments";
import { Media } from "./collections/Media";
import { Messages } from "./collections/Messages";
import { Orders } from "./collections/Orders";
import { Users } from "./collections/Users";
import { Home } from "./globals/Home";
import { SiteConfig, Theme } from "./globals/SiteConfig";

const dirname = path.dirname(fileURLToPath(import.meta.url));

// Clever Cloud injects POSTGRESQL_ADDON_URI and CELLAR_ADDON_*; DATABASE_URL wins when set.
const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRESQL_ADDON_URI || "";
const cellar = {
  host: process.env.CELLAR_ADDON_HOST,
  key: process.env.CELLAR_ADDON_KEY_ID,
  secret: process.env.CELLAR_ADDON_KEY_SECRET,
  bucket: process.env.CELLAR_BUCKET,
};
const onVercel = Boolean(process.env.VERCEL);
const cellarReady =Boolean(cellar.host && cellar.key && cellar.secret && cellar.bucket);

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || "",
  // No serverURL: media URLs stay relative, which next/image accepts on any domain.
  admin: {
    user: Users.slug,
    importMap: { baseDir: dirname },
    meta: { titleSuffix: " · MHHair" },
    components: {
      beforeDashboard: ["@/components/admin/DashboardStats#DashboardStats"],
    },
  },
  i18n: { supportedLanguages: { fr }, fallbackLanguage: "fr" },
  collections: [Courses, Enrollments, Users, Orders, Messages, Media],
  globals: [Home, SiteConfig, Theme],
  db: postgresAdapter({
    // Small Clever Cloud plans allow very few connections. On Vercel every function instance
    // has its own pool, so each one keeps a single connection and drops it quickly when idle.
    pool: {
      connectionString: databaseUrl,
      max: onVercel ? 1 : 3,
      idleTimeoutMillis: onVercel ? 5000 : 10000,
    },
    // Clever Cloud ships extension tables and views in the public schema.
    // Without this filter the dev schema push tries to drop them and fails.
    extensions: ["postgis"],
    tablesFilter: [
      "!spatial_ref_sys",
      "!geography_columns",
      "!geometry_columns",
      "!raster_columns",
      "!raster_overviews",
      "!pg_buffercache*",
      "!pg_stat_statements*",
    ],
  }),
  plugins: [
    // Images go to Cellar (S3-compatible) when it is configured, to the local media/ folder otherwise.
    s3Storage({
      enabled: cellarReady,
      collections: { media: true },
      bucket: cellar.bucket || "",
      config: {
        endpoint: `https://${cellar.host}`,
        region: "us-east-1",
        forcePathStyle: true,
        credentials: { accessKeyId: cellar.key || "", secretAccessKey: cellar.secret || "" },
      },
    }),
  ],
  sharp,
  onInit: async (payload) => {
    // Lets Vercel close idle connections before it suspends a function instance.
    const pool = (payload.db as { pool?: Parameters<typeof attachDatabasePool>[0] }).pool;
    if (onVercel && pool) attachDatabasePool(pool);
  },
  graphQL: { disable: true },
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
  telemetry: false,
});
