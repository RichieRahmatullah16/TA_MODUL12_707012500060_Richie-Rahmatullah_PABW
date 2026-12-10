import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/client";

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

export default function LoanDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loan, setLoan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errorStatus, setErrorStatus] = useState(null);

  useEffect(() => {
    async function loadLoan() {
      try {
        const data = await apiRequest(`/loans/${id}`);
        setLoan(data);
      } catch (err) {
        setError(err.message);
        setErrorStatus(err.status || null);
      } finally {
        setLoading(false);
      }
    }

    loadLoan();
  }, [id]);

  async function handleReturn() {
    setError("");
    setBusy(true);
    try {
      const today = getTodayDate();
      const payload = {
        status: "Dikembalikan",
        ...(!loan.tanggal_kembali && today >= loan.tanggal_pinjam
          ? { tanggal_kembali: today }
          : {}),
      };
      const updated = await apiRequest(`/loans/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setLoan((curr) => ({ ...curr, ...updated, book: curr.book }));
    } catch (err) {
      setError(err.message);
      setErrorStatus(err.status || null);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      `Hapus peminjaman #${id}? Tindakan ini tidak dapat dibatalkan.`,
    );
    if (!confirmed) return;

    setError("");
    setBusy(true);
    try {
      await apiRequest(`/loans/${id}`, { method: "DELETE" });
      navigate("/loans", {
        state: { message: `Peminjaman #${id} berhasil dihapus.` },
      });
    } catch (err) {
      setError(err.message);
      setErrorStatus(err.status || null);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="inline-block w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-gray-500 dark:text-gray-400">
          Memuat detail peminjaman...
        </p>
      </div>
    );
  }

  if (!loan) {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm text-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          {errorStatus === 403
            ? "Akses Ditolak (403 Forbidden)"
            : errorStatus === 404
              ? "Data Tidak Ditemukan (404)"
              : "Gagal Memuat Peminjaman"}
        </h1>
        <div
          role="alert"
          className="p-4 mb-6 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-900 dark:text-red-400 border border-red-200 dark:border-red-900"
        >
          {error || "Peminjaman tidak dapat diakses."}
        </div>
        <Link
          to="/loans"
          className="inline-flex items-center text-white bg-primary-700 hover:bg-primary-800 font-medium rounded-lg text-sm px-5 py-2.5 transition-colors"
        >
          ← Kembali ke Daftar Peminjaman
        </Link>
      </div>
    );
  }

  const isReturned = loan.status === "Dikembalikan";

  return (
    <section className="max-w-2xl mx-auto my-6 p-6 sm:p-8 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xs">
      <div className="mb-6">
        <Link
          to="/loans"
          className="inline-flex items-center text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-primary-600 dark:hover:text-primary-400"
        >
          ← Kembali ke Peminjaman Saya
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 mb-6 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-800 dark:text-red-400 border border-red-200 dark:border-red-900"
        >
          {errorStatus && <span className="font-semibold">Error {errorStatus}: </span>}
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
          Peminjaman #{loan.id}
        </span>
        <span
          className={`text-xs font-semibold px-3 py-1 rounded-full ${
            isReturned
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
              : "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300"
          }`}
        >
          {loan.status}
        </span>
      </div>

      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        <Link
          to={`/books/${loan.book_id}`}
          className="hover:text-primary-600 dark:hover:text-primary-400"
        >
          {loan.book?.judul || `Buku #${loan.book_id}`}
        </Link>
      </h1>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 mb-6 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm">
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Tanggal Pinjam</dt>
          <dd className="mt-1 font-semibold text-gray-900 dark:text-white">
            {formatDate(loan.tanggal_pinjam)}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500 dark:text-gray-400">Tanggal Kembali</dt>
          <dd className="mt-1 font-semibold text-gray-900 dark:text-white">
            {formatDate(loan.tanggal_kembali)}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center gap-3">
        {!isReturned && (
          <button
            type="button"
            onClick={handleReturn}
            disabled={busy}
            className="inline-flex items-center text-white bg-emerald-600 hover:bg-emerald-700 font-medium rounded-lg text-sm px-4 py-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            {busy ? "Memproses..." : "Tandai Dikembalikan"}
          </button>
        )}
        <button
          type="button"
          onClick={handleDelete}
          disabled={busy}
          className="inline-flex items-center text-white bg-red-600 hover:bg-red-700 font-medium rounded-lg text-sm px-4 py-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          Hapus Peminjaman
        </button>
      </div>
    </section>
  );
}
