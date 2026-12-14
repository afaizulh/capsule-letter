import { ALLOWED_EXTENSIONS, MAX_FILE_BYTES } from "@/lib/constants";

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

export function fileExtension(name: string): string {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

export async function validateAttachment(file: File): Promise<string | null> {
  if (file.size <= 0) return "Attachment is empty.";
  if (file.size > MAX_FILE_BYTES) return "Attachment must not exceed 2 MB.";

  const ext = fileExtension(file.name);
  if (!ALLOWED_EXTENSIONS.includes(ext as (typeof ALLOWED_EXTENSIONS)[number])) {
    return "Unsupported attachment format.";
  }

  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());

  let matches = false;
  if (ext === "jpg" || ext === "jpeg") {
    matches = startsWith(head, [0xff, 0xd8, 0xff]);
  } else if (ext === "png") {
    matches = startsWith(head, [0x89, 0x50, 0x4e, 0x47]);
  } else if (ext === "pdf") {
    matches = startsWith(head, [0x25, 0x50, 0x44, 0x46]);
  } else if (ext === "docx") {
    matches = startsWith(head, [0x50, 0x4b, 0x03, 0x04]);
  } else if (ext === "doc") {
    matches = startsWith(head, [0xd0, 0xcf, 0x11, 0xe0]);
  }

  if (!matches) return "File content does not match its extension.";

  return null;
}
