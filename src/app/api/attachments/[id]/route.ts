import { type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getAttachmentData } from "@/lib/data/repositories";

// Serves an attachment's bytes. Images render inline (for previews); everything
// else downloads. Requires an authenticated session (the browser sends the
// cookie automatically for <img> and download links).
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { id } = await params;
  const data = await getAttachmentData(id);
  if (!data) {
    return new Response("Not found", { status: 404 });
  }

  const bytes = Buffer.from(data.dataBase64, "base64");
  // Only raster images preview inline. SVG is excluded — it can carry scripts
  // and would be a stored-XSS vector if rendered inline.
  const isImage =
    data.mimeType.startsWith("image/") && data.mimeType !== "image/svg+xml";
  // Strip non-ASCII and characters that would break the quoted header value.
  const asciiName =
    data.fileName.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_") || "file";

  return new Response(bytes, {
    headers: {
      "Content-Type": data.mimeType,
      "Content-Length": String(bytes.length),
      "Content-Disposition": `${isImage ? "inline" : "attachment"}; filename="${asciiName}"`,
      "Cache-Control": "private, max-age=3600",
      // Defense in depth for served user content.
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
