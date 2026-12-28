// Form options. The values must match the CHECK constraints in
// migrations/*_create_events.sql, or the event insert is rejected.

export const LEVELS = [
  { value: '8-12', label: '8 a 12 años' },
  // Stored as '13-18' (see the table's CHECK), but it is also the version adults read.
  { value: '13-18', label: '13 años o más' },
] as const;
export const levelLabel = (level: string) => LEVELS.find((l) => l.value === level)!.label;

export const INTERESTS = [
  { value: 'moon', label: 'La Luna' },
  { value: 'planets', label: 'Planetas' },
  { value: 'stars', label: 'Estrellas' },
  { value: 'constellations', label: 'Constelaciones' },
] as const;

export const BOROUGHS = [
  { value: 'alvaro-obregon', label: 'Álvaro Obregón' },
  { value: 'azcapotzalco', label: 'Azcapotzalco' },
  { value: 'benito-juarez', label: 'Benito Juárez' },
  { value: 'coyoacan', label: 'Coyoacán' },
  { value: 'cuajimalpa', label: 'Cuajimalpa de Morelos' },
  { value: 'cuauhtemoc', label: 'Cuauhtémoc' },
  { value: 'gustavo-a-madero', label: 'Gustavo A. Madero' },
  { value: 'iztacalco', label: 'Iztacalco' },
  { value: 'iztapalapa', label: 'Iztapalapa' },
  { value: 'magdalena-contreras', label: 'La Magdalena Contreras' },
  { value: 'miguel-hidalgo', label: 'Miguel Hidalgo' },
  { value: 'milpa-alta', label: 'Milpa Alta' },
  { value: 'tlahuac', label: 'Tláhuac' },
  { value: 'tlalpan', label: 'Tlalpan' },
  { value: 'venustiano-carranza', label: 'Venustiano Carranza' },
  { value: 'xochimilco', label: 'Xochimilco' },
  { value: 'edomex', label: 'Estado de México' },
  { value: 'fuera', label: 'Fuera de la Ciudad de México' },
] as const;
