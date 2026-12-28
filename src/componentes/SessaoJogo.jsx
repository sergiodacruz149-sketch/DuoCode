import { useEffect } from "react";
import { AgeGate15Plus } from "../AgeGate15Plus";

export function SessaoJogo(props) {
  useEffect(() => {
    try {
      if (localStorage.getItem("duocode_age_15_ok") === "1") {
        props?.onSair?.();
      }
    } catch {}
  }, [props]);

  const handleConfirm = (ok) => {
    props?.onComplete?.(ok);
    props?.onSair?.();
  };

  return (
    <div className="p-4">
      <AgeGate15Plus onConfirm={handleConfirm} />
    </div>
  );
}

export default SessaoJogo;
