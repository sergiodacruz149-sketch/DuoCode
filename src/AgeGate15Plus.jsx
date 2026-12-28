import { useState } from "react";

export function AgeGate15Plus({ onConfirm }) {
  const [confirmed, setConfirmed] = useState(false);

  const handleConfirm = () => {
    setConfirmed(true);
    onConfirm?.(true);
  };

  return (
    <section className="max-w-md mx-auto p-6 rounded-xl border bg-white text-slate-900 space-y-4">
      <h2 className="text-lg font-semibold">Confirmação de idade</h2>
      <p className="text-sm text-slate-600">
        Para continuar, confirma que tens 15 anos ou mais.
      </p>
      <button
        type="button"
        onClick={handleConfirm}
        className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700"
      >
        Confirmo que tenho 15 anos ou mais
      </button>
      {confirmed && (
        <p className="text-sm text-emerald-700">Idade confirmada (15+).</p>
      )}
    </section>
  );
}
