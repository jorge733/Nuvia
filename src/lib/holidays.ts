// Feriados nacionales de Chile, calculados por año según la ley vigente.
import { addDays, dayKey, diffDays, weekday } from "./time";

export type Holiday = { day: string; name: string; irrenunciable?: boolean };

const pad = (n: number) => String(n).padStart(2, "0");
const key = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

/** Domingo de Pascua (algoritmo gregoriano anónimo). */
function easter(y: number) {
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return key(y, month, day);
}

/** Ley 19.668: martes, miércoles o jueves → lunes anterior; viernes → lunes siguiente. */
function toMonday(k: string) {
  const wd = weekday(k);
  if (wd >= 2 && wd <= 4) return addDays(k, 1 - wd);
  if (wd === 5) return addDays(k, 3);
  return k;
}

/** Solsticio de invierno (día en hora de Chile), aproximación de Meeus. */
function juneSolstice(y: number) {
  const t = (y - 2000) / 1000;
  const jde = 2451716.56767 + 365241.62603 * t + 0.00325 * t ** 2 + 0.00888 * t ** 3 - 0.0003 * t ** 4;
  return dayKey(new Date((jde - 2440587.5) * 86400000));
}

/** Iglesias Evangélicas (Ley 20.299): martes → viernes anterior; miércoles → viernes siguiente. */
function evangelicas(y: number) {
  const k = key(y, 10, 31);
  const wd = weekday(k);
  if (wd === 2) return addDays(k, -4);
  if (wd === 3) return addDays(k, 2);
  return k;
}

const cache = new Map<number, Holiday[]>();

export function holidaysOf(y: number): Holiday[] {
  const hit = cache.get(y);
  if (hit) return hit;
  const e = easter(y);
  const list: Holiday[] = [
    { day: key(y, 1, 1), name: "Año Nuevo", irrenunciable: true },
    { day: addDays(e, -2), name: "Viernes Santo" },
    { day: addDays(e, -1), name: "Sábado Santo" },
    { day: key(y, 5, 1), name: "Día del Trabajo", irrenunciable: true },
    { day: key(y, 5, 21), name: "Glorias Navales" },
    { day: toMonday(key(y, 6, 29)), name: "San Pedro y San Pablo" },
    { day: key(y, 7, 16), name: "Virgen del Carmen" },
    { day: key(y, 8, 15), name: "Asunción de la Virgen" },
    { day: key(y, 9, 18), name: "Independencia Nacional", irrenunciable: true },
    { day: key(y, 9, 19), name: "Glorias del Ejército", irrenunciable: true },
    { day: toMonday(key(y, 10, 12)), name: "Encuentro de Dos Mundos" },
    { day: evangelicas(y), name: "Día de las Iglesias Evangélicas" },
    { day: key(y, 11, 1), name: "Día de Todos los Santos" },
    { day: key(y, 12, 8), name: "Inmaculada Concepción" },
    { day: key(y, 12, 25), name: "Navidad", irrenunciable: true },
  ];
  if (y >= 2021) list.push({ day: juneSolstice(y), name: "Día de los Pueblos Indígenas" });
  // Días extra que unen fines de semana largos.
  if (weekday(key(y, 1, 1)) === 0) list.push({ day: key(y, 1, 2), name: "Feriado de Año Nuevo" });
  if (weekday(key(y, 9, 18)) === 2) list.push({ day: key(y, 9, 17), name: "Feriado de Fiestas Patrias" });
  if (weekday(key(y, 9, 19)) === 4) list.push({ day: key(y, 9, 20), name: "Feriado de Fiestas Patrias" });

  list.sort((a, b) => a.day.localeCompare(b.day));
  cache.set(y, list);
  return list;
}

/** Feriados entre dos días (incluidos), agrupados por día. */
export function holidaysBetween(first: string, last: string) {
  const out = new Map<string, Holiday>();
  const y1 = Number(first.slice(0, 4));
  const y2 = Number(last.slice(0, 4));
  for (let y = y1; y <= y2; y++)
    for (const h of holidaysOf(y)) if (diffDays(h.day, first) >= 0 && diffDays(last, h.day) >= 0) out.set(h.day, h);
  return out;
}
