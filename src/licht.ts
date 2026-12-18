/* Licht und Dunst auf der Piste, für alle Teile gleich. Nur so stehen Tore, Netze und Bäume in derselben Landschaft. */

/** Richtung zur Sonne. Im Modell des Tors ist dasselbe Licht schon eingerechnet. */
const [X, Y, Z] = [-0.718, 0.601, 0.351];

/** So weit wandert ein Schatten je Meter Höhe */
export const WURF = { x: -X / Y, z: -Z / Y };

export const LICHT = `
  const vec3 SONNE = vec3(${X}, ${Y}, ${Z});
  const vec3 DUNST = vec3(.80, .872, .935);
  vec3 ferne(vec3 c, float d){ return mix(c, DUNST, 1. - exp(-max(d, 0.) * .0105)); }`;
