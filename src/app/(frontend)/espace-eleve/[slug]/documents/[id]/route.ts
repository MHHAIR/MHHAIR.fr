import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { readFile } from "fs/promises";
import path from "path";
import { DOCUMENTS_PREFIX } from "@/collections/Documents";
import { cellar, cellarClientConfig, cellarReady } from "@/lib/cellar";
import { getCurrentUser, payloadClient, relationId } from "@/lib/data";

const client = cellarReady ? new S3Client(cellarClientConfig) : null;

const missing = () => new Response("Introuvable", { status: 404 });

/**
 * Hands a bonus file of a course to a student enrolled in that course (or to the owner).
 * The file is only reachable through here: the access is checked on every download, and a link
 * passed on to someone else answers "Introuvable".
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const documentId = Number(id);
  const user = await getCurrentUser();
  // Same answer whether the visitor is signed out, not enrolled, or the file does not exist.
  if (!user || !Number.isInteger(documentId) || documentId <= 0) return missing();

  const payload = await payloadClient();
  const found = await payload.find({
    collection: "courses",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const course = found.docs[0];
  // The file must belong to this very course: an enrollment elsewhere opens nothing here.
  if (!course || !(course.documents ?? []).map(relationId).includes(documentId)) return missing();

  if (user.role !== "owner") {
    const enrollment = await payload.count({
      collection: "enrollments",
      where: { user: { equals: user.id }, course: { equals: course.id } },
      overrideAccess: true,
    });
    if (!enrollment.totalDocs) return missing();
  }

  const document = await payload.findByID({
    collection: "documents",
    id: documentId,
    depth: 0,
    overrideAccess: true,
    disableErrors: true,
  });
  if (!document?.filename) return missing();

  const headers = new Headers({
    "Content-Type": document.mimeType || "application/octet-stream",
    // The name is the one the owner uploaded; the encoded form keeps accents intact.
    "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(document.filename)}`,
    // Personal, access-checked content: no shared cache may keep a copy.
    "Cache-Control": "private, no-store",
  });

  try {
    if (client) {
      const object = await client.send(
        new GetObjectCommand({ Bucket: cellar.bucket, Key: `${DOCUMENTS_PREFIX}/${document.filename}` }),
      );
      if (!object.Body) return missing();
      if (object.ContentLength != null) headers.set("Content-Length", String(object.ContentLength));
      return new Response(object.Body.transformToWebStream(), { headers });
    }
    // Without Cellar (local development) uploads sit in the documents/ folder of the project.
    const file = await readFile(path.join(process.cwd(), "documents", path.basename(document.filename)));
    return new Response(new Uint8Array(file), { headers });
  } catch (error) {
    payload.logger.error({ err: error, documentId }, "document download");
    return missing();
  }
}
