export const TZ = "Asia/Jakarta";

export const EDIT_WINDOW_DAYS = 3;
export const DELETE_WINDOW_DAYS = 7;

export const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const ATTACHMENT_BUCKET = "attachments";

export const ALLOWED_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "pdf",
  "doc",
  "docx",
] as const;

export const ALLOWED_MIME: Record<string, string[]> = {
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
  pdf: ["application/pdf"],
  doc: ["application/msword", "application/x-ole-storage", "application/CDFV2"],
  docx: [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/zip",
    "application/x-zip",
  ],
};

export const INLINE_EXTENSIONS = ["jpg", "jpeg", "png", "pdf"];
