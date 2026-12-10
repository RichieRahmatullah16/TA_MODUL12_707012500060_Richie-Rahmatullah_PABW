import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, getBookCoverUrl } from "../api/client";
import { useAuth } from "../auth/AuthContext";

export default function BooksPage() {
  const { token } = useAuth();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadBooks() {
      try {
        const data = await apiRequest("/books");
        setBooks(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadBooks();
  }, []);

  return (
    <section className="bg-white dark:bg-gray-900 rounded-2xl shadow-xs border border-gray-100 dark:border-gray-800 overflow-hidden">
      <div className="py-8 px-4 mx-auto max-w-screen-xl lg:py-14 lg:px-6">
        <div className="mx-auto max-w-screen-sm text-center lg:mb-12 mb-8">
          <h1 className="mb-3 text-3xl lg:text-4xl tracking-tight font-extrabold text-gray-900 dark:text-white">
            Katalog Buku SiPustaka
          </h1>
          <p className="font-light text-gray-500 sm:text-lg dark:text-gray-400">
            Jelajahi koleksi buku perpustakaan digital yang terhubung langsung
            dengan REST API Laravel SiPustaka.
          </p>

          {token && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/books/new"
                className="inline-flex items-center gap-2 text-white bg-primary-700 hover:bg-primary-800 focus:ring-4 focus:ring-primary-300 font-medium rounded-lg text-sm px-5 py-2.5 dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors shadow-xs"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Tambah Buku Baru
              </Link>
              <Link
                to="/loans"
                className="inline-flex items-center gap-2 text-gray-900 bg-white border border-gray-300 hover:bg-gray-100 focus:ring-4 focus:ring-gray-100 font-medium rounded-lg text-sm px-5 py-2.5 dark:bg-gray-800 dark:text-white dark:border-gray-600 dark:hover:bg-gray-700 transition-colors"
              >
                Lihat Peminjaman Saya
              </Link>
            </div>
          )}
        </div>

        {error && (
          <div
            className="p-4 mb-8 text-sm text-red-800 rounded-lg bg-red-50 dark:bg-gray-800 dark:text-red-400 border border-red-200 dark:border-red-900"
            role="alert"
          >
            <span className="font-medium">Error:</span> {error}
          </div>
        )}

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="p-5 bg-white rounded-xl border border-gray-200 shadow-xs dark:bg-gray-800 dark:border-gray-700 animate-pulse"
              >
                <div className="h-48 w-full bg-gray-200 dark:bg-gray-700 rounded-lg mb-4" />
                <div className="h-6 w-3/4 bg-gray-200 dark:bg-gray-700 rounded-sm mb-3" />
                <div className="h-4 w-1/2 bg-gray-200 dark:bg-gray-700 rounded-sm mb-2" />
                <div className="h-4 w-2/3 bg-gray-200 dark:bg-gray-700 rounded-sm" />
              </div>
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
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
            <h3 className="mt-3 text-lg font-medium text-gray-900 dark:text-white">
              Belum ada buku
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {error
                ? "Gagal memuat data katalog buku dari server."
                : "Koleksi perpustakaan masih kosong."}
            </p>
            {token && !error && (
              <div className="mt-6">
                <Link
                  to="/books/new"
                  className="inline-flex items-center text-white bg-primary-700 hover:bg-primary-800 font-medium rounded-lg text-sm px-4 py-2"
                >
                  Tambah Buku Pertama
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book) => {
              const coverUrl = getBookCoverUrl(book);
              return (
                <article
                  key={book.id}
                  className="bg-white rounded-xl border border-gray-200 shadow-xs hover:shadow-md transition-shadow dark:bg-gray-800 dark:border-gray-700 flex flex-col overflow-hidden"
                >
                  <Link
                    to={`/books/${book.id}`}
                    className="block h-52 bg-gray-100 dark:bg-gray-700/60 overflow-hidden relative"
                  >
                    {coverUrl ? (
                      <img
                        src={coverUrl}
                        alt={`Sampul ${book.judul}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 p-4 text-center">
                        <svg
                          className="w-12 h-12 mb-2"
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
                        <span className="text-xs font-medium">
                          Tanpa Sampul
                        </span>
                      </div>
                    )}
                    <span
                      className={`absolute top-3 right-3 text-xs font-semibold px-2.5 py-1 rounded-full shadow-xs ${
                        Number(book.stok) > 0
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/90 dark:text-emerald-200"
                          : "bg-red-100 text-red-800 dark:bg-red-900/90 dark:text-red-200"
                      }`}
                    >
                      Stok: {book.stok}
                    </span>
                  </Link>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400 mb-2">
                        <span className="bg-primary-100 text-primary-800 font-medium px-2.5 py-0.5 rounded-sm dark:bg-primary-900/60 dark:text-primary-300">
                          Tahun {book.tahun_terbit}
                        </span>
                        {book.cover_url && (
                          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                            Bersampul
                          </span>
                        )}
                      </div>

                      <h2 className="mb-2 text-xl font-bold tracking-tight text-gray-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 transition-colors line-clamp-2">
                        <Link to={`/books/${book.id}`}>{book.judul}</Link>
                      </h2>

                      <dl className="text-sm text-gray-600 dark:text-gray-300 space-y-1 mb-4">
                        <div className="flex gap-1.5">
                          <dt className="text-gray-400 dark:text-gray-500">
                            Penulis:
                          </dt>
                          <dd className="font-medium truncate">
                            {book.penulis}
                          </dd>
                        </div>
                        <div className="flex gap-1.5">
                          <dt className="text-gray-400 dark:text-gray-500">
                            Penerbit:
                          </dt>
                          <dd className="truncate">{book.penerbit}</dd>
                        </div>
                      </dl>
                    </div>

                    <div className="pt-4 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between">
                      <span className="text-xs text-gray-400 dark:text-gray-500">
                        ID #{book.id}
                      </span>
                      <Link
                        to={`/books/${book.id}`}
                        className="inline-flex items-center font-medium text-primary-600 dark:text-primary-400 hover:underline text-sm group"
                      >
                        Lihat Detail
                        <svg
                          className="ml-1.5 w-4 h-4 transition-transform group-hover:translate-x-1"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
