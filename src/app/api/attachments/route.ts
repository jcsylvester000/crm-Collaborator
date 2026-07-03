import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  createAttachment,
  getWorkspaceSettings,
} from "@/lib/data/repositories";
import {
  canWrite,
  MAX_ATTACHMENT_BYTES,
  type TargetType,
} from "@/lib/data/types";

const TARGET_TYPES: TargetType[] = ["person", "company", "opportunity"];

// Multipart upload endpoint — bypasses the ~1 MB server-action body limit so
// files up to MAX_ATTACHMENT_BYTES can be attached to a record.
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  if (!canWrite(user.role)) {
    return NextResponse.json({ error: "Read-only role." }, { status: 403 });
  }

  const form = await request.formData();
  const file = form.get("file");
  const targetType = String(form.get("targetType") ?? "");
  const targetId = String(form.get("targetId") ?? "");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }
  if (!TARGET_TYPES.includes(targetType as TargetType) || !targetId) {
    return NextResponse.json({ error: "Invalid target." }, { status: 400 });
  }
  // Effective cap = the admin-configured MB cap, never above the hard ceiling.
  const settings = await getWorkspaceSettings();
  const capMb = Math.min(
    Math.max(1, settings.attachmentCapMb || 5),
    MAX_ATTACHMENT_BYTES / (1024 * 1024),
  );
  const capBytes = capMb * 1024 * 1024;
  if (file.size > capBytes) {
    return NextResponse.json(
      { error: `File exceeds the ${capMb} MB limit.` },
      { status: 413 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const attachment = await createAttachment({
    fileName: file.name || "file",
    mimeType: file.type || "application/octet-stream",
    size: buffer.length,
    dataBase64: buffer.toString("base64"),
    targetType: targetType as TargetType,
    targetId,
    uploaderName: user.name,
  });

  return NextResponse.json({ attachment });
}
