import path from "path";
import { fileURLToPath } from "url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { resendAdapter } from "@payloadcms/email-resend";
import { s3Storage } from "@payloadcms/storage-s3";
import { attachDatabasePool } from "@vercel/functions";
import { fr } from "payload/i18n/fr";
import { buildConfig } from "payload";
import sharp from "sharp";
import { Courses } from "./collections/Courses";
import { Documents, DOCUMENTS_PREFIX } from "./collections/Documents";
import { Enrollments } from "./collections/Enrollments";
import { Media } from "./collections/Media";
import { Messages } from "./collections/Messages";
import { Orders } from "./collections/Orders";
import { Users } from "./collections/Users";
import { Home } from "./globals/Home";
import { cellar, cellarClientConfig, cellarReady, MEDIA_FILE_PATH } from "./lib/cellar";
import { SiteConfig, Theme } from "./globals/SiteConfig";
import { emailReady, emailSender } from "./lib/notify";

const dirname = path.dirname(fileURLToPath(import.meta.url));

// Clever Cloud injects POSTGRESQL_ADDON_URI and CELLAR_ADDON_*; DATABASE_URL wins when set.
const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRESQL_ADDON_URI || "";
const onVercel = Boolean(process.env.VERCEL);
// The build runs several workers, each with its own pool, while the live site keeps its connections.
const building = process.env.NEXT_PHASE === "phase-production-build";

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || "",
  // No serverURL: media URLs stay relative, which next/image accepts on any domain.
  admin: {
    user: Users.slug,
    importMap: { baseDir: dirname },
    // Same tab icon as the public site, in place of Payload's own.
    meta: {
      titleSuffix: " · MHHair",
      icons: [
        { rel: "icon", type: "image/png", url: "/images/favicon.png" },
        { rel: "apple-touch-icon", type: "image/png", url: "/images/apple-icon.png" },
      ],
    },
    // French day/month order in every list and date field.
    dateFormat: "dd/MM/yyyy HH:mm",
    // The admin opens in the cream look of the site; the owner can still switch to dark in her account.
    theme: "all",
    components: {
      beforeDashboard: ["@/components/admin/DashboardStats#DashboardStats"],
      graphics: {
        Icon: "@/components/admin/Brand#Icon",
        Logo: "@/components/admin/Brand#Logo",
      },
    },
  },
  // Emails go through Resend once RESEND_API_KEY is set; without it nothing is sent.
  email: emailReady
    ? resendAdapter({
        apiKey: process.env.RESEND_API_KEY || "",
        defaultFromAddress: emailSender().address,
        defaultFromName: emailSender().name,
      })
    : undefined,
  i18n: { supportedLanguages: { fr }, fallbackLanguage: "fr" },
  collections: [Courses, Documents, Enrollments, Users, Orders, Messages, Media],
  globals: [Home, SiteConfig, Theme],
  db: postgresAdapter({
    // Small Clever Cloud plans allow very few connections (5 here). On Vercel every function instance
    // has its own pool, so each one keeps a single connection and drops it quickly when idle.
    // On Clever Cloud a deployment starts the new instance before stopping the old one: 2 + 2 stays under the limit.
    pool: {
      connectionString: databaseUrl,
      max: onVercel || building ? 1 : 2,
      idleTimeoutMillis: onVercel || building ? 5000 : 10000,
      // The database itself closes a connection left idle for 30 seconds. A Vercel build or a
      // suspended function cannot run the timer above, and used to hold its connection for
      // minutes after it stopped: two builds in a row took 4 of the 5 and the site went down.
      options: "-c idle_session_timeout=30000",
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
      collections: {
        media: {
          // Image URLs point at our own route, which reads Cellar without touching the database.
          generateFileURL: ({ filename, prefix }) =>
            [MEDIA_FILE_PATH, prefix, encodeURIComponent(filename)].filter(Boolean).join("/"),
        },
        // Paid files live in their own folder and keep Payload's access-checked address.
        documents: { prefix: DOCUMENTS_PREFIX },
      },
      bucket: cellar.bucket || "",
      config: cellarClientConfig,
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
