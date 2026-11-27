import path from "path";
import { fileURLToPath } from "url";
import { postgresAdapter } from "@payloadcms/db-postgres";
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

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || "",
  serverURL: process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000",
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
    pool: { connectionString: process.env.DATABASE_URL || "" },
  }),
  sharp,
  graphQL: { disable: true },
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
  telemetry: false,
});
