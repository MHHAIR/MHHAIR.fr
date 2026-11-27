// Cellar is Clever Cloud's S3-compatible storage; the add-on injects CELLAR_ADDON_*.
export const cellar = {
  host: process.env.CELLAR_ADDON_HOST,
  key: process.env.CELLAR_ADDON_KEY_ID,
  secret: process.env.CELLAR_ADDON_KEY_SECRET,
  bucket: process.env.CELLAR_BUCKET,
};

export const cellarReady = Boolean(cellar.host && cellar.key && cellar.secret && cellar.bucket);

export const cellarClientConfig = {
  endpoint: `https://${cellar.host}`,
  region: "us-east-1",
  forcePathStyle: true,
  credentials: { accessKeyId: cellar.key || "", secretAccessKey: cellar.secret || "" },
};

/** Public path of a stored image, served by src/app/api/media-file. */
export const MEDIA_FILE_PATH = "/api/media-file";
