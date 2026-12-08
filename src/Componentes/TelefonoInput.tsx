import { useId, useState } from 'react';
import { normalizarTelefono, numeroLocal, paises, separarTelefono } from '../utils/paises';

interface TelefonoInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export default function TelefonoInput({ label, value, onChange }: TelefonoInputProps) {
  const id = useId();
  const { pais: detectado, local } = separarTelefono(value);
  const [codigoElegido, setCodigoElegido] = useState<string>();
  const pais = paises.find(item => item.codigo === codigoElegido) ?? detectado;
  const enlace = normalizarTelefono(value);

  return (
    <>
      <label className="form-label" htmlFor={id}>{label}</label>
      <div className="flex gap-2 flex-wrap">
        <select
          className="form-input w-auto"
          aria-label="País del número de WhatsApp"
          value={pais.codigo}
          onChange={event => {
            const elegido = paises.find(item => item.codigo === event.target.value);
            if (!elegido) return;
            setCodigoElegido(elegido.codigo);
            onChange(local ? elegido.prefijo + local : '');
          }}
        >
          {paises.map(item => (
            <option key={item.codigo} value={item.codigo}>{item.bandera} {item.nombre} (+{item.prefijo})</option>
          ))}
        </select>
        <input
          id={id}
          className="form-input flex-1"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="Número local"
          value={local}
          onChange={event => {
            const digitos = numeroLocal(event.target.value);
            setCodigoElegido(pais.codigo);
            onChange(digitos ? pais.prefijo + digitos : '');
          }}
        />
      </div>
      {enlace && <p className="text-sm text-muted mt-2">Se usará: wa.me/{enlace}</p>}
    </>
  );
}
