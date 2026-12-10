import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { apiRequest } from "../api/client";

function getTodayDate() {
  return new Date().toISOString().split("T")[0];
}

function formatDate(dateString) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function LoansPage() {
  const location = useLocation();
  const [loans, setLoans] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState(
    location.state?.message || "",
  );

  const [form, setForm] = useState({
    book_id: "",
    tanggal_pinjam: getTodayDate(),
    tanggal_kembali: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [busyLoanId, setBusyLoanId] = useState(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [loansData, booksData] = await Promise.all([
          apiRequest("/loans"),
          apiRequest("/books"),
        ]);
        setLoans(Array.isArray(loansData) ? loansData : []);
        const listBooks = Array.isArray(booksData) ? booksData : [];
        setBooks(listBooks);
        if (listBooks.length > 0) {
          setForm((curr) =>
            curr.book_id ? curr : { ...curr, book_id: String(listBooks[0].id) },
          );
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  async function handleCreateLoan(event) {
    event.preventDefault();
    setError("");
    setSuccessMessage("");
    setSubmitting(true);

    try {
      const payload = {
        book_id: form.book_id ? Number(form.book_id) : "",
        tanggal_pinjam: form.tanggal_pinjam,
        ...(form.tanggal_kembali
          ? { tanggal_kembali: form.tanggal_kembali }
          : {}),
      };

      const created = await apiRequest("/loans", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setLoans((current) => [created, ...current]);
      setSuccessMessage("Peminjaman buku berhasil dicatat.");
      setForm((current) => ({ ...current, tanggal_kembali: "" }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMarkReturned(loan) {
    setError("");
    setSuccessMessage("");
    setBusyLoanId(loan.id);

    try {
      const today = getTodayDate();
      const payload = {
        status: "Dikembalikan",
        ...(!loan.tanggal_kembali && today >= loan.tanggal_pinjam
          ? { tanggal_kembali: today }
          : {}),
      };

      const updated = await apiRequest(`/loans/${loan.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      setLoans((current) =>
        current.map((item) =>
          item.id === loan.id
            ? { ...item, ...updated, book: item.book }
            : item,
        ),
      );
      setSuccessMessage(
        `Status peminjaman #${loan.id} berhasil diubah menjadi Dikembalikan.`,
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyLoanId(null);
    }
  }

  async function handleDeleteLoan(loan) {
    const confirmed = window.confirm(
      `Hapus data peminjaman #${loan.id} (${loan.book?.judul || "Buku"})?`,
    );
    if (!confirmed) return;

    setError("");
    setSuccessMessage("");
    setBusyLoanId(loan.id);

    try {
      await apiRequest(`/loans/${loan.id}`, { method: "DELETE" });
      setLoans((current) => current.filter((item) => item.id !== loan.id));
      setSuccessMessage(`Peminjaman #${loan.id} berhasil dihapus.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyLoanId(null);
    }
  }

  return (
    <div className="space-y-8">
      <section className="p-6 sm:p-8 bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-gray-100 dark:border-gray-800">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white">
            Peminjaman Saya
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Kelola daftar buku yang sedang Anda pinjam, tandai dikembalikan,
            atau hapus riwayat peminjaman milik Anda.
          </p>
        </div>

        {successMessage && (
          <div className="p-4 mb-5 text-sm text-emerald-800 rounded-lg bg-emerald-50 dark:bg-gray-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">
            {successMessage}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-4 mb-5 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-800 dark:text-red-400 border border-red-200 dark:border-red-900"
          >
            <span className="font-medium">Error:</span> {error}
          </div>
        )}

        <div className="p-5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 mb-8">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            Buat Peminjaman Baru
          </h2>
          <form
            onSubmit={handleCreateLoan}
            noValidate
            className="grid gap-4 md:grid-cols-4 items-end"
          >
            <div className="md:col-span-2">
              <label
                htmlFor="book_id"
                className="block mb-1.5 text-sm font-medium text-gray-900 dark:text-white"
              >
                Pilih Buku
              </label>
              <select
                id="book_id"
                name="book_id"
                value={form.book_id}
                onChange={(e) =>
                  setForm((curr) => ({ ...curr, book_id: e.target.value }))
                }
                className="bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              >
                <option value="">-- Pilih buku --</option>
                {books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.judul} (Stok: {book.stok})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="loan_tanggal_pinjam"
                className="block mb-1.5 text-sm font-medium text-gray-900 dark:text-white"
              >
                Tanggal Pinjam
              </label>
              <input
                id="loan_tanggal_pinjam"
                type="date"
                value={form.tanggal_pinjam}
                onChange={(e) =>
                  setForm((curr) => ({
                    ...curr,
                    tanggal_pinjam: e.target.value,
                  }))
                }
                className="bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="loan_tanggal_kembali"
                className="block mb-1.5 text-sm font-medium text-gray-900 dark:text-white"
              >
                Tanggal Kembali (Opsional)
              </label>
              <input
                id="loan_tanggal_kembali"
                type="date"
                value={form.tanggal_kembali}
                onChange={(e) =>
                  setForm((curr) => ({
                    ...curr,
                    tanggal_kembali: e.target.value,
                  }))
                }
                className="bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              />
            </div>

            <div className="md:col-span-4">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center text-white bg-primary-700 hover:bg-primary-800 focus:ring-4 focus:ring-primary-300 font-medium rounded-lg text-sm px-5 py-2.5 dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Menyimpan..." : "+ Pinjam Buku"}
              </button>
            </div>
          </form>
        </div>

        {loading ? (
          <div className="py-12 text-center">
            <div className="inline-block w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              Memuat daftar peminjaman...
            </p>
          </div>
        ) : loans.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              Belum ada peminjaman
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Silakan pilih buku di atas atau buka katalog untuk meminjam buku.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {loans.map((loan) => {
              const isReturned = loan.status === "Dikembalikan";
              const isBusy = busyLoanId === loan.id;

              return (
                <article
                  key={loan.id}
                  className="p-5 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-gray-400 dark:text-gray-500">
                        Peminjaman #{loan.id}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          isReturned
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300"
                        }`}
                      >
                        {loan.status || "Dipinjam"}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      <Link
                        to={`/books/${loan.book_id}`}
                        className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                      >
                        {loan.book?.judul || `Buku #${loan.book_id}`}
                      </Link>
                    </h3>

                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Tanggal Pinjam:{" "}
                      <span className="font-medium text-gray-800 dark:text-gray-200">
                        {formatDate(loan.tanggal_pinjam)}
                      </span>{" "}
                      &bull; Tanggal Kembali:{" "}
                      <span className="font-medium text-gray-800 dark:text-gray-200">
                        {formatDate(loan.tanggal_kembali)}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/loans/${loan.id}`}
                      className="inline-flex items-center text-gray-700 bg-gray-100 hover:bg-gray-200 font-medium rounded-lg text-xs sm:text-sm px-3.5 py-2 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600 transition-colors"
                    >
                      Detail
                    </Link>

                    {!isReturned && (
                      <button
                        type="button"
                        onClick={() => handleMarkReturned(loan)}
                        disabled={isBusy}
                        className="inline-flex items-center text-white bg-emerald-600 hover:bg-emerald-700 focus:ring-4 focus:ring-emerald-200 font-medium rounded-lg text-xs sm:text-sm px-3.5 py-2 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? "Memproses..." : "Tandai Dikembalikan"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDeleteLoan(loan)}
                      disabled={isBusy}
                      className="inline-flex items-center text-white bg-red-600 hover:bg-red-700 focus:ring-4 focus:ring-red-200 font-medium rounded-lg text-xs sm:text-sm px-3.5 py-2 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Hapus
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
