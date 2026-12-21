import { apiBlobRequest, apiRequest } from "./api";

export const ALLOWED_MATERIAL_EXTENSIONS = [".pdf", ".doc", ".docx"];
export const MAX_MATERIAL_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function getCourseMaterials(courseId) {
  return apiRequest(`/courses/${courseId}/materials`, {
    method: "GET",
  });
}

export function uploadCourseMaterial(courseId, file) {
  const formData = new FormData();
  formData.append("file", file);

  // Do not set Content-Type manually so the browser supplies the multipart boundary.
  return apiRequest(`/courses/${courseId}/materials`, {
    method: "POST",
    body: formData,
  });
}

export function parseContentDispositionFilename(
  headerValue,
  fallback = "material"
) {
  if (typeof headerValue !== "string" || !headerValue) {
    return fallback;
  }

  const utf8Match = headerValue.match(/filename\*\s*=\s*UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      // Fall through to quoted filename
    }
  }

  const basicMatch = headerValue.match(/filename\s*=\s*"([^"]+)"/i);
  if (basicMatch?.[1]) {
    return basicMatch[1].trim();
  }

  return fallback;
}

export async function downloadMaterial(materialId, fallbackFilename) {
  const { blob, response } = await apiBlobRequest(
    `/materials/${materialId}/download`,
    { method: "GET" }
  );

  const filename = parseContentDispositionFilename(
    response.headers.get("content-disposition"),
    fallbackFilename || "material"
  );

  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    // Allow the browser to initiate the download before revoking the URL.
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  return filename;
}

export function deleteMaterial(materialId) {
  return apiRequest(`/materials/${materialId}`, {
    method: "DELETE",
  });
}
