import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { DOCUMENTS_PREFIX } from "@/collections/Documents";
import { cellar, cellarClientConfig, cellarReady } from "@/lib/cellar";

// Images are public (Media read access is "anyone"), so they are streamed straight from Cellar.
// Going through Payload's own file route costs one database query per image, and a page with
// fifteen photos exhausts the few connections the database plan allows.
const client = cellarReady ? new S3Client(cellarClientConfig) : null;

export async function GET(request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  if (!client) return new Response("Stockage non configuré", { status: 503 });
  // This route holds the original, full-size files. A browser that opens one as a page of its own
  // (address bar, "open image in new tab") is refused: pages only ever show resized copies.
  // Share previews (WhatsApp, Facebook) and search engines do not send this header and still pass.
  if (request.headers.get("sec-fetch-dest") === "document") return new Response("Introuvable", { status: 404 });
  const { key } = await params;
  // The bucket also holds the paid course documents. They are only handed out by the student
  // area, after the enrollment check: this public route must never read that folder.
  // Tested on the whole path: an encoded slash inside one segment ("documents%2Ffiche.pdf") must not slip through.
  if (key.join("/").replace(/^\/+/, "").toLowerCase().startsWith(`${DOCUMENTS_PREFIX}/`)) {
    return new Response("Introuvable", { status: 404 });
  }

  try {
    const object = await client.send(new GetObjectCommand({ Bucket: cellar.bucket, Key: key.join("/") }));
    if (!object.Body) return new Response("Introuvable", { status: 404 });

    const headers = new Headers({
      "Content-Type": object.ContentType || "application/octet-stream",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    });
    if (object.ContentLength != null) headers.set("Content-Length", String(object.ContentLength));
    if (object.ETag) headers.set("ETag", object.ETag);
    return new Response(object.Body.transformToWebStream(), { headers });
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
    if (status === 404 || status === 403) return new Response("Introuvable", { status: 404 });
    throw error;
  }
}
