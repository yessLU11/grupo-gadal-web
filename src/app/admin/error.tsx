"use client";

export default function ErrorPanel({ retry }: { retry: () => void }) {
  return (
    <main className="flex-1 flex items-center justify-center bg-zinc-50 px-4">
      <div role="alert" className="max-w-sm text-center">
        <h1 className="text-xl font-black">No pudimos cargar el panel</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Puede ser un fallo temporal del servicio. Tu sesión no se ha cerrado.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="mt-5 h-11 rounded-lg bg-[#FAAE34] px-6 text-sm font-black text-[#21272A] hover:bg-[#e99e28]"
        >
          Reintentar
        </button>
      </div>
    </main>
  );
}
