import { AgeGate15Plus } from "../AgeGate15Plus";

export function SessaoJogo(props) {
  return (
    <div className="p-4">
      <AgeGate15Plus onConfirm={(ok) => props?.onComplete?.(ok)} />
    </div>
  );
}

export default SessaoJogo;
