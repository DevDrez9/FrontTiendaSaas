const datosPaises: [codigo: string, nombre: string, prefijo: string, zonas?: string[]][] = [
  ['BO', 'Bolivia', '591'],
  ['DE', 'Alemania', '49'],
  ['AR', 'Argentina', '54'],
  ['AU', 'Australia', '61'],
  ['BR', 'Brasil', '55'],
  ['CA', 'Canadá', '1'],
  ['CL', 'Chile', '56'],
  ['CN', 'China', '86'],
  ['CO', 'Colombia', '57'],
  ['CR', 'Costa Rica', '506'],
  ['CU', 'Cuba', '53'],
  ['EC', 'Ecuador', '593'],
  ['SV', 'El Salvador', '503'],
  ['ES', 'España', '34'],
  ['US', 'Estados Unidos', '1'],
  ['FR', 'Francia', '33'],
  ['GT', 'Guatemala', '502'],
  ['GF', 'Guayana Francesa', '594'],
  ['HT', 'Haití', '509'],
  ['HN', 'Honduras', '504'],
  ['IN', 'India', '91'],
  ['IT', 'Italia', '39'],
  ['JP', 'Japón', '81'],
  ['MX', 'México', '52'],
  ['NI', 'Nicaragua', '505'],
  ['NL', 'Países Bajos', '31'],
  ['PA', 'Panamá', '507'],
  ['PY', 'Paraguay', '595'],
  ['PE', 'Perú', '51'],
  ['PT', 'Portugal', '351'],
  ['PR', 'Puerto Rico', '1', ['1787', '1939']],
  ['GB', 'Reino Unido', '44'],
  ['DO', 'República Dominicana', '1', ['1809', '1829', '1849']],
  ['CH', 'Suiza', '41'],
  ['UY', 'Uruguay', '598'],
  ['VE', 'Venezuela', '58'],
  ['BZ', 'Belice', '501'],
  ['GY', 'Guyana', '592'],
  ['SR', 'Surinam', '597'],
];

export const paises = datosPaises.map(([codigo, nombre, prefijo, zonas]) => ({
  codigo, nombre, prefijo, zonas,
  bandera: String.fromCodePoint(...Array.from(codigo, letra => 127397 + letra.charCodeAt(0))),
})).sort((a, b) => Number(b.codigo === 'BO') - Number(a.codigo === 'BO') ||
  a.nombre.localeCompare(b.nombre, 'es'));

export function soloDigitos(valor: string) {
  return valor.replace(/\D/g, '');
}

export function numeroLocal(valor: string) {
  return soloDigitos(valor).replace(/^0+/, '');
}

export function separarTelefono(valor: string, codigoGeo?: string) {
  const digitos = soloDigitos(valor);
  const predeterminado = paises.find(pais => pais.codigo === codigoGeo) ?? paises[0];
  const coincidencias = paises.flatMap(pais => (pais.zonas ?? [pais.prefijo])
    .filter(prefijo => digitos.startsWith(prefijo))
    .map(prefijo => ({ pais, prefijo })))
    .sort((a, b) => b.prefijo.length - a.prefijo.length);
  const primerPrefijo = coincidencias[0]?.prefijo;
  const pais = coincidencias.find(item => item.prefijo === primerPrefijo && item.pais === predeterminado)?.pais
    ?? coincidencias.find(item => item.prefijo === primerPrefijo && item.pais.codigo === 'US')?.pais
    ?? coincidencias[0]?.pais;

  return {
    pais: pais ?? predeterminado,
    local: numeroLocal(pais ? digitos.slice(pais.prefijo.length) : digitos),
    reconocido: Boolean(pais),
  };
}

export function normalizarTelefono(valor: string) {
  const { pais, local, reconocido } = separarTelefono(valor);
  if (reconocido) return local ? pais.prefijo + local : '';
  return soloDigitos(valor);
}
