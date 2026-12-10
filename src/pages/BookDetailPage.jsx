import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest, getBookCoverUrl } from "../api/client";
import { useAuth } from "../auth/AuthContext";

function getTodayDate() {
  return new Date().toISOString().split("T")[0];
}

function formatDate(dateString) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function BookDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [errorStatus, setErrorStatus] = useState(null);

  const [loanForm, setLoanForm] = useState({
    tanggal_pinjam: getTodayDate(),
    tanggal_kembali: "",
  });
  const [borrowing, setBorrowing] = useState(false);
  const [loanError, setLoanError] = useState("");

  useEffect(() => {
    async function loadBook() {
      try {
        const data = await apiRequest(`/books/${id}`);
        setBook(data);
      } catch (err) {
        setError(err.message);
        setErrorStatus(err.status || null);
      } finally {
        setLoading(false);
      }
    }

    loadBook();
  }, [id]);

  async function handleDelete() {
    const confirmed = window.confirm(
      `Hapus buku "${book?.judul}" beserta sampulnya? Tindakan ini tidak dapat dibatalkan.`,
    );
    if (!confirmed) return;

    setError("");
    setDeleting(true);

    try {
      await apiRequest(`/books/${id}`, { method: "DELETE" });
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  }

  async function handleBorrow(event) {
    event.preventDefault();
    setLoanError("");
    setBorrowing(true);

    try {
      const payload = {
        book_id: Number(id),
        tanggal_pinjam: loanForm.tanggal_pinjam,
        ...(loanForm.tanggal_kembali
          ? { tanggal_kembali: loanForm.tanggal_kembali }
          : {}),
      };

      await apiRequest("/loans", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      navigate("/loans", {
        state: {
          message: `Berhasil meminjam buku "${book?.judul}".`,
        },
      });
    } catch (err) {
      setLoanError(err.message);
    } finally {
      setBorrowing(false);
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="inline-block w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-gray-500 dark:text-gray-400">
          Memuat detail buku...
        </p>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-center">
        <div
          role="alert"
          className="p-4 mb-4 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-900 dark:text-red-400 border border-red-200 dark:border-red-900"
        >
          {errorStatus && (
            <span className="font-semibold">Error {errorStatus}: </span>
          )}
          {error || "Buku tidak ditemukan"}
        </div>
        <Link
          to="/"
          className="inline-flex items-center text-primary-600 dark:text-primary-400 hover:underline font-medium"
        >
          ← Kembali ke katalog buku
        </Link>
      </div>
    );
  }

  const coverUrl = getBookCoverUrl(book);

  return (
    <section className="bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-gray-100 dark:border-gray-800 p-6 sm:p-8 lg:p-10">
      <div className="mb-6">
        <Link
          to="/"
          className="inline-flex items-center text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400"
        >
          ← Kembali ke Katalog Buku
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 mb-6 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-800 dark:text-red-400 border border-red-200 dark:border-red-900"
        >
          <span className="font-medium">Error:</span> {error}
        </div>
      )}

      <div className="grid gap-8 md:grid-cols-12 items-start">
        <div className="md:col-span-5 lg:col-span-4">
          <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 aspect-[3/4] flex items-center justify-center">
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={`Sampul ${book.judul}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center p-6 text-gray-400 dark:text-gray-500">
                <svg
                  className="mx-auto w-16 h-16 mb-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                    d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                  />
                </svg>
                <p className="text-sm font-medium">Sampul belum tersedia</p>
              </div>
            )}
          </div>
          {coverUrl && (
            <a
              href={coverUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center text-xs font-medium text-primary-600 dark:text-primary-400 hover:underline"
            >
              Buka sampul asli ({book.cover_name || "cover"}) ↗
            </a>
          )}
        </div>

        <div className="md:col-span-7 lg:col-span-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="bg-primary-100 text-primary-800 text-xs font-medium px-2.5 py-0.5 rounded-sm dark:bg-primary-900/60 dark:text-primary-300">
                Tahun {book.tahun_terbit}
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-sm ${
                  Number(book.stok) > 0
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                    : "bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-300"
                }`}
              >
                Stok tersedia: {book.stok}
              </span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white mb-4">
              {book.judul}
            </h1>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm">
              <div>
                <dt className="text-gray-500 dark:text-gray-400">Penulis</dt>
                <dd className="mt-0.5 font-semibold text-gray-900 dark:text-white">
                  {book.penulis}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500 dark:text-gray-400">Penerbit</dt>
                <dd className="mt-0.5 font-semibold text-gray-900 dark:text-white">
                  {book.penerbit}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500 dark:text-gray-400">
                  Tahun Terbit
                </dt>
                <dd className="mt-0.5 font-semibold text-gray-900 dark:text-white">
                  {book.tahun_terbit}
                </dd>
              </div>
              <div>
                <dt className="text-gray-500 dark:text-gray-400">
                  Ditambahkan Pada
                </dt>
                <dd className="mt-0.5 font-semibold text-gray-900 dark:text-white">
                  {formatDate(book.created_at)}
                </dd>
              </div>
            </dl>
          </div>

          {token ? (
            <>
              <div className="flex flex-wrap items-center gap-3 pt-2 pb-5 border-b border-gray-100 dark:border-gray-800">
                <Link
                  to={`/books/${id}/edit`}
                  className="inline-flex items-center text-gray-900 bg-white border border-gray-300 hover:bg-gray-100 focus:ring-4 focus:ring-gray-100 font-medium rounded-lg text-sm px-4 py-2 dark:bg-gray-800 dark:text-white dark:border-gray-600 dark:hover:bg-gray-700 transition-colors"
                >
                  Ubah Buku
                </Link>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="inline-flex items-center text-white bg-red-600 hover:bg-red-700 focus:ring-4 focus:ring-red-300 font-medium rounded-lg text-sm px-4 py-2 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {deleting ? "Menghapus..." : "Hapus Buku"}
                </button>
              </div>

              <div className="p-5 rounded-xl bg-primary-50/60 dark:bg-gray-800 border border-primary-100 dark:border-gray-700">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                  Pinjam Buku Ini
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                  Catat peminjaman buku ke daftar peminjaman pribadi Anda.
                </p>

                {loanError && (
                  <div
                    role="alert"
                    className="p-3 mb-4 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-900 dark:text-red-400 border border-red-200 dark:border-red-900"
                  >
                    <span className="font-medium">Error:</span> {loanError}
                  </div>
                )}

                <form
                  onSubmit={handleBorrow}
                  noValidate
                  className="grid gap-4 sm:grid-cols-2"
                >
                  <div>
                    <label
                      htmlFor="tanggal_pinjam"
                      className="block mb-1.5 text-sm font-medium text-gray-900 dark:text-white"
                    >
                      Tanggal Pinjam
                    </label>
                    <input
                      id="tanggal_pinjam"
                      type="date"
                      value={loanForm.tanggal_pinjam}
                      onChange={(e) =>
                        setLoanForm((curr) => ({
                          ...curr,
                          tanggal_pinjam: e.target.value,
                        }))
                      }
                      className="bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="tanggal_kembali"
                      className="block mb-1.5 text-sm font-medium text-gray-900 dark:text-white"
                    >
                      Rencana Tanggal Kembali (Opsional)
                    </label>
                    <input
                      id="tanggal_kembali"
                      type="date"
                      value={loanForm.tanggal_kembali}
                      onChange={(e) =>
                        setLoanForm((curr) => ({
                          ...curr,
                          tanggal_kembali: e.target.value,
                        }))
                      }
                      className="bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={borrowing}
                      className="inline-flex items-center justify-center text-white bg-primary-700 hover:bg-primary-800 focus:ring-4 focus:ring-primary-300 font-medium rounded-lg text-sm px-5 py-2.5 dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {borrowing ? "Memproses peminjaman..." : "Pinjam Buku"}
                    </button>
                  </div>
                </form>
              </div>
            </>
          ) : (
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-300">
              Ingin meminjam atau mengelola data buku ini?{" "}
              <Link
                to="/login"
                className="font-medium text-primary-600 dark:text-primary-400 hover:underline"
              >
                Login terlebih dahulu
              </Link>
              .
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
