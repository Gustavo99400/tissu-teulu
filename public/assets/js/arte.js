// Ilustraciones e iconos de la marca
import { ICONOS } from './iconos.js';
export const icono = (n, s = 28) => `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[n] || ICONOS.Regalos}</svg>`;

const COLORES = { rosa: '#F2C9BD', salvia: '#9DB09A', mostaza: '#E5AE4B', cafe: '#D8A47F', crema: '#FBF5EC', terracota: '#C8694F' };
export const TIPOS = ['oso', 'conejo', 'gato', 'pulpo', 'flor'];
export const TONOS = Object.keys(COLORES);

export function ilustracion(tipo = 'oso', tono = 'cafe', alt = '') {
  const c = COLORES[tono] || COLORES.cafe, c2 = '#FBF5EC', k = '#2A2220';
  const st = `stroke="${k}" stroke-width="2"`;
  const ini = `<svg class="ami" viewBox="0 -14 120 150" role="img" aria-label="${alt}">`;
  if (tipo === 'flor') {
    const flor = (x, y, col) => `<g transform="translate(${x} ${y})">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cy="-13" rx="9" ry="13" transform="rotate(${a})" fill="${col}" ${st}/>`).join('')}<circle r="9" fill="#8A5A35" ${st}/></g>`;
    return ini + `<g fill="none" stroke="#5F7A5B" stroke-width="4" stroke-linecap="round"><path d="M60 122V45M54 122Q45 80 30 58M66 122Q76 80 91 62"/></g>${flor(30, 44, '#E5AE4B')}${flor(90, 46, c)}${flor(60, 20, '#E5AE4B')}<path d="M32 78L60 130 88 78Q60 96 32 78z" fill="#F2C9BD" ${st} stroke-linejoin="round"/><path d="M60 108c-22-14-20 14 0 0s22 14 0 0l-9 18m9-18 9 18" fill="none" stroke="#A9472F" stroke-width="3"/></svg>`;
  }
  const orejas = {
    oso: `<circle cx="32" cy="24" r="14" fill="${c}" ${st}/><circle cx="88" cy="24" r="14" fill="${c}" ${st}/>`,
    conejo: `<ellipse cx="42" cy="16" rx="9" ry="28" fill="${c}" ${st} transform="rotate(-12 42 16)"/><ellipse cx="78" cy="16" rx="9" ry="28" fill="${c}" ${st} transform="rotate(12 78 16)"/>`,
    gato: `<path d="M25 40L27 8l27 17zM95 40L93 8 66 25z" fill="${c}" ${st} stroke-linejoin="round"/>`
  }[tipo] || '';
  const cuerpo = tipo === 'pulpo'
    ? [[27, 92, 40], [46, 102, 14], [74, 102, -14], [93, 92, -40]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="17" fill="${c}" ${st} transform="rotate(${a} ${x} ${y})"/>`).join('')
    : `<ellipse cx="34" cy="96" rx="9" ry="16" fill="${c}" ${st} transform="rotate(35 34 96)"/><ellipse cx="86" cy="96" rx="9" ry="16" fill="${c}" ${st} transform="rotate(-35 86 96)"/><ellipse cx="60" cy="101" rx="27" ry="26" fill="${c}" ${st}/><ellipse cx="60" cy="105" rx="15" ry="16" fill="${c2}"/><ellipse cx="43" cy="124" rx="13" ry="9" fill="${c}" ${st}/><ellipse cx="77" cy="124" rx="13" ry="9" fill="${c}" ${st}/>`;
  return ini + `${orejas}${cuerpo}<ellipse cx="60" cy="56" rx="42" ry="36" fill="${c}" ${st}/><path d="M36 34q4 4 8 0t8 0 8 0 8 0 8 0 8 0M28 43q4 4 8 0t8 0 8 0 8 0 8 0 8 0 8 0 8 0" fill="none" stroke="${k}" opacity=".13" stroke-width="1.5"/><circle cx="45" cy="57" r="4" fill="${k}"/><circle cx="75" cy="57" r="4" fill="${k}"/><circle cx="36" cy="68" r="6" fill="#A9472F" opacity=".35"/><circle cx="84" cy="68" r="6" fill="#A9472F" opacity=".35"/><path d="M54 66q3 4 6 0q3 4 6 0" fill="none" ${st} stroke-linecap="round"/></svg>`;
}
