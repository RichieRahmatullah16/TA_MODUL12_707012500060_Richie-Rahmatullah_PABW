import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest, getBookCoverUrl } from "../api/client";

// Sesuai aturan validasi StoreBookRequest & UpdateBookRequest Laravel:
// mimes:jpg,jpeg,png dan max:2048 (2 MB)
const ACCEPTED_COVERS = ".jpg,.jpeg,.png";
const MAX_COVER_SIZE = 2 * 1024 * 1024;

export default function BookFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
    judul: "",
    penulis: "",
    penerbit: "",
    tahun_terbit: "",
    stok: "",
  });
  const [coverFile, setCoverFile] = useState(null);
  const [currentCoverUrl, setCurrentCoverUrl] = useState("");
  const [currentCoverName, setCurrentCoverName] = useState("");
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState(null);

  useEffect(() => {
    if (!isEdit) return;

    async function loadBook() {
      try {
        const data = await apiRequest(`/books/${id}`);
        setForm({
          judul: data.judul ?? "",
          penulis: data.penulis ?? "",
          penerbit: data.penerbit ?? "",
          tahun_terbit: String(data.tahun_terbit ?? ""),
          stok: String(data.stok ?? ""),
        });
        setCurrentCoverUrl(getBookCoverUrl(data) || "");
        setCurrentCoverName(data.cover_name || "");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadBook();
  }, [id, isEdit]);

  // Pratinjau file sampul baru dan cleanup Object URL
  const previewUrl = useMemo(() => {
    if (!coverFile) return "";
    const isImage =
      /\.(jpe?g|png)$/i.test(coverFile.name) ||
      coverFile.type.startsWith("image/");
    return isImage ? URL.createObjectURL(coverFile) : "";
  }, [coverFile]);

  useEffect(() => {
    if (!previewUrl) return;
    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleChange(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  function handleCoverChange(event) {
    const selected = event.target.files[0] || null;
    if (selected && selected.size > MAX_COVER_SIZE) {
      setError("Ukuran sampul maksimal 2 MB.");
      setFieldErrors(null);
      event.target.value = "";
      setCoverFile(null);
      return;
    }

    setError("");
    setFieldErrors(null);
    setCoverFile(selected);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors(null);
    setSubmitting(true);

    // Kirim sebagai FormData (multipart/form-data) agar mendukung upload sampul
    const formData = new FormData();
    formData.append("judul", form.judul);
    formData.append("penulis", form.penulis);
    formData.append("penerbit", form.penerbit);
    formData.append("tahun_terbit", form.tahun_terbit);
    formData.append("stok", form.stok);

    if (coverFile) {
      formData.append("cover", coverFile);
    }

    if (isEdit) {
      // Method spoofing: PHP hanya membaca file upload pada request POST
      formData.append("_method", "PATCH");
    }

    try {
      const data = await apiRequest(isEdit ? `/books/${id}` : "/books", {
        method: "POST",
        body: formData,
      });

      navigate(`/books/${data.id ?? id}`);
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.errors || null);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="inline-block w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-gray-500 dark:text-gray-400">Memuat form...</p>
      </div>
    );
  }

  const displayedPreview = previewUrl || currentCoverUrl;

  return (
    <section className="max-w-2xl mx-auto my-6 p-6 sm:p-8 bg-white border border-gray-200 rounded-xl shadow-xs dark:bg-gray-800 dark:border-gray-700">
      <div className="mb-6">
        <Link
          to={isEdit ? `/books/${id}` : "/"}
          className="inline-flex items-center text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400"
        >
          ← Batal &amp; Kembali
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          {isEdit ? "Ubah Data Buku" : "Tambah Buku Baru"}
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {isEdit
            ? "Perbarui informasi buku atau ganti gambar sampul."
            : "Tambahkan koleksi buku baru ke katalog SiPustaka."}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 mb-6 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-900 dark:text-red-400 border border-red-200 dark:border-red-900"
        >
          <span className="font-medium">Error:</span> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label
            htmlFor="judul"
            className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
          >
            Judul Buku
          </label>
          <input
            id="judul"
            name="judul"
            type="text"
            value={form.judul}
            onChange={handleChange}
            maxLength={200}
            placeholder="Misal: Pemrograman Web Modern dengan Laravel & React"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
            required
          />
          {fieldErrors?.judul && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {fieldErrors.judul[0]}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="penulis"
              className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
            >
              Penulis
            </label>
            <input
              id="penulis"
              name="penulis"
              type="text"
              value={form.penulis}
              onChange={handleChange}
              maxLength={150}
              placeholder="Misal: Richie Rahmatullah"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
              required
            />
            {fieldErrors?.penulis && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {fieldErrors.penulis[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="penerbit"
              className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
            >
              Penerbit
            </label>
            <input
              id="penerbit"
              name="penerbit"
              type="text"
              value={form.penerbit}
              onChange={handleChange}
              maxLength={150}
              placeholder="Misal: Informatika Bandung"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
              required
            />
            {fieldErrors?.penerbit && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {fieldErrors.penerbit[0]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="tahun_terbit"
              className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
            >
              Tahun Terbit
            </label>
            <input
              id="tahun_terbit"
              name="tahun_terbit"
              type="number"
              value={form.tahun_terbit}
              onChange={handleChange}
              placeholder="2026"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
              required
            />
            {fieldErrors?.tahun_terbit && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {fieldErrors.tahun_terbit[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="stok"
              className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
            >
              Stok
            </label>
            <input
              id="stok"
              name="stok"
              type="number"
              value={form.stok}
              onChange={handleChange}
              placeholder="5"
              className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
              required
            />
            {fieldErrors?.stok && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {fieldErrors.stok[0]}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="cover"
            className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
          >
            Sampul Buku (Opsional, JPG/JPEG/PNG, maks. 2 MB)
          </label>
          <input
            id="cover"
            name="cover"
            type="file"
            accept={ACCEPTED_COVERS}
            onChange={handleCoverChange}
            className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white"
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Format yang diizinkan: jpg, jpeg, atau png. Ukuran maksimal 2 MB.
          </p>
          {fieldErrors?.cover && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
              {fieldErrors.cover[0]}
            </p>
          )}

          {displayedPreview && (
            <div className="mt-4 p-4 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                {previewUrl
                  ? `Pratinjau Sampul Baru (${coverFile?.name})`
                  : `Sampul Saat Ini (${currentCoverName || "cover"})`}
              </p>
              <img
                src={displayedPreview}
                alt="Pratinjau sampul buku"
                className="max-h-60 rounded-lg border border-gray-200 dark:border-gray-700 object-contain"
              />
            </div>
          )}
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full text-white bg-primary-700 hover:bg-primary-800 focus:ring-4 focus:ring-primary-300 font-medium rounded-lg text-sm px-5 py-3 text-center dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? "Menyimpan..."
              : isEdit
                ? "Simpan Perubahan"
                : "Simpan Buku"}
          </button>
        </div>
      </form>
    </section>
  );
}
