export const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api";

export function getBookCoverUrl(book) {
  if (!book) return null;
  const base =
    book.cover_url ||
    (book.cover_name && book.id ? `${API_URL}/books/${book.id}/cover` : null);
  if (!base) return null;
  if (!book.updated_at) return base;
  const separator = base.includes("?") ? "&" : "?";
  return `${base}${separator}t=${encodeURIComponent(book.updated_at)}`;
}

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem("access_token");
  const isFormData = options.body instanceof FormData;

  const headers = {
    // Accept wajib agar Laravel selalu membalas dalam format JSON
    Accept: "application/json",
    // FormData (upload sampul) tidak boleh diberi Content-Type manual
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      "Tidak dapat terhubung ke server. Pastikan backend Laravel (php artisan serve) sedang berjalan.",
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    // 401: Token Sanctum tidak berlaku lagi (sudah logout atau dihapus)
    if (response.status === 401 && token) {
      localStorage.removeItem("access_token");
      localStorage.removeItem("user");
      window.dispatchEvent(new Event("auth:expired"));
    }

    // 422: Error validasi Form Request Laravel { message, errors: { field: [pesan] } }
    const validationMessage = data?.errors
      ? Object.values(data.errors).flat().join(" ")
      : "";

    const fallbackMessages = {
      401: "Sesi tidak valid atau kredensial salah (401).",
      403: "Anda tidak memiliki izin untuk mengakses data ini (403).",
      404: "Data tidak ditemukan (404).",
      409: "Data sudah terdaftar atau terjadi konflik (409).",
      422: "Data yang dikirim tidak valid (422).",
    };

    const message =
      validationMessage ||
      data?.message ||
      fallbackMessages[response.status] ||
      `Request gagal dengan status ${response.status}`;

    const error = new Error(message);
    error.status = response.status;
    error.errors = data?.errors || null;
    throw error;
  }

  return data;
}
