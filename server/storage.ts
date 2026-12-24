import "server-only";
import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { db, local } from "./db";
import sharp from "sharp";
const store = new S3Client({
  endpoint: process.env.S3_ENDPOINT || undefined,
  forcePathStyle: true,
});
const key = (id: string) => ({
  Bucket: process.env.S3_BUCKET,
  Key: "assets/" + id,
});
export async function upload(
  file: File,
  title: string,
  isPublic = false,
  projectId?: string,
  untrusted = false,
) {
  if (!file.size || file.size > 3000000) throw Error("Invalid size");
  let data: Buffer = Buffer.from(await file.arrayBuffer());
  const mime = file.type;
  if (
    mime === "application/pdf" &&
    !untrusted &&
    /\.pdf$/i.test(file.name) &&
    data.subarray(0, 5).toString() === "%PDF-"
  ) {
    if (
      /\/(JavaScript|JS|Launch|EmbeddedFile|OpenAction)\b/i.test(
        data.toString("latin1"),
      )
    )
      throw Error("Active document");
  } else {
    const img = sharp(data, { limitInputPixels: 20000000 });
    const format = (await img.metadata()).format;
    if (
      !format ||
      !["jpeg", "png", "webp"].includes(format) ||
      mime !== "image/" + format ||
      !new RegExp(
        "\\." + (format === "jpeg" ? "jpe?g" : format) + "$",
        "i",
      ).test(file.name)
    )
      throw Error("Invalid image");
    data = await img.toBuffer();
  }
  const id = crypto.randomUUID();
  if (local) {
    await mkdir(".local/assets", { recursive: true, mode: 0o700 });
    await writeFile(".local/assets/" + id, data, { mode: 0o600 });
  } else
    await store.send(
      new PutObjectCommand({ ...key(id), Body: data, ContentType: mime }),
    );
  return db.asset.create({
    data: { id, projectId, title, mime, bytes: data.length, public: isPublic },
  });
}
export async function download(id: string, mime: string) {
  const disposition =
    mime === "application/pdf"
      ? 'attachment; filename="MR-' + id + '.pdf"'
      : "inline";
  if (local)
    return new Response(new Uint8Array(await readFile(".local/assets/" + id)), {
      headers: {
        "Content-Type": mime,
        "Content-Disposition": disposition,
        "Cache-Control": "private, no-store",
      },
    });
  const url = await getSignedUrl(
    store,
    new GetObjectCommand({
      ...key(id),
      ResponseContentDisposition: disposition,
      ResponseCacheControl: "private, no-store",
    }),
    { expiresIn: 60 },
  );
  return new Response(null, {
    status: 302,
    headers: { Location: url, "Cache-Control": "private, no-store" },
  });
}
