// How each story is cut into chapters: which blocks of its text go together (counted from 0, as
// they appear in the markdown), the drawing beside them, the tone of the band, and sometimes a
// big number. Numbers and labels only repeat what those same paragraphs say, already checked
// against their source. The blocks left at the end are the invitation to go out and look: they
// close the page, over the night sky.
//
// Tones: a the culture's material, light · b its strong colour · c "what it really is": science,
// always on the same blue night, so a reader learns to tell the myth from what we know today.
//        n night, for the parts of the myth that happen in the dark
export type Tone = 'a' | 'b' | 'c' | 'n';
export interface Chapter {
  from: number;
  to: number;
  art: string;
  tone: Tone;
  big?: [value: string, label: string];
}
const ch = (from: number, to: number, art: string, tone: Tone, value?: string, label?: string): Chapter => ({ from, to, art, tone, big: value ? [value, label!] : undefined });

export const CHAPTERS: Record<string, Chapter[]> = {
  'pleyades/mexica-8-12': [
    ch(0, 1, 'gavilla', 'a', '52', 'años en cada paquete'), ch(2, 2, 'apagado', 'n'), ch(3, 3, 'cerro', 'a'), ch(4, 4, 'raton', 'b'),
    ch(5, 5, 'cruce', 'a'), ch(6, 7, 'fuego', 'b'),
  ],
  'pleyades/mexica-13-18': [
    ch(0, 1, 'gavilla', 'a', '52', 'años en una gavilla'), ch(2, 2, 'cerro', 'n'), ch(3, 3, 'raton', 'b'), ch(4, 4, 'cruce', 'a'),
    ch(5, 5, 'fuego', 'b'), ch(6, 6, 'lupa', 'a'),
  ],
  'luna/mexica-8-12': [
    ch(0, 1, 'fases', 'a'), ch(2, 2, 'ofrendas', 'b', '4', 'días de preparación'), ch(3, 3, 'fuego', 'n', '4', 'veces lo intentó'), ch(4, 4, 'solyluna', 'a'),
    ch(5, 5, 'axolotl', 'b'), ch(6, 6, 'oculta', 'c'),
  ],
  'luna/mexica-13-18': [
    ch(0, 1, 'fases', 'a', '29', 'días tarda su ciclo'), ch(2, 2, 'ofrendas', 'b', '4', 'días de preparación'), ch(3, 3, 'fuego', 'n'), ch(4, 4, 'axolotl', 'a'),
    ch(5, 5, 'solyluna', 'b'), ch(6, 6, 'lupa', 'a'), ch(7, 7, 'oculta', 'c'),
  ],
  'pleyades/griega-8-12': [
    ch(0, 0, 'trigo', 'a', '40', 'noches y días escondidas'), ch(1, 1, 'hermanas', 'b', '7', 'hermanas'), ch(2, 2, 'persecucion', 'a'), ch(3, 3, 'barco', 'b'),
    ch(4, 4, 'seis', 'a'), ch(5, 5, 'lupa', 'c'),
  ],
  'pleyades/griega-13-18': [
    ch(0, 0, 'trigo', 'a', '40', 'noches y días ocultas'), ch(1, 1, 'barco', 'b'), ch(2, 2, 'persecucion', 'a', '7', 'años las siguió'), ch(3, 3, 'seis', 'b'),
    ch(4, 5, 'lupa', 'c', '+1,000', 'estrellas en realidad'),
  ],
  'orion/griega-8-12': [
    ch(0, 0, 'escudo', 'a'), ch(1, 1, 'escorpion', 'b'), ch(2, 2, 'subebaja', 'a'), ch(3, 3, 'maza', 'b'), ch(4, 4, 'cinturon', 'c'),
  ],
  'orion/griega-13-18': [
    ch(0, 1, 'escudo', 'a', '4', 'muertes distintas'), ch(2, 2, 'escorpion', 'b'), ch(3, 5, 'flechas', 'a'), ch(6, 6, 'maza', 'b'), ch(7, 8, 'cinturon', 'c'),
  ],
  'luna/griega-8-12': [
    ch(0, 0, 'familia', 'a'), ch(1, 1, 'carro', 'b'), ch(2, 2, 'luz', 'a'), ch(3, 4, 'fases', 'c'),
  ],
  'luna/griega-13-18': [
    ch(0, 0, 'familia', 'a'), ch(1, 1, 'carro', 'b'), ch(2, 2, 'luz', 'a'), ch(3, 3, 'libro', 'b'), ch(4, 5, 'fases', 'c'),
  ],
  'jupiter/grecolatina-8-12': [
    ch(0, 0, 'errante', 'a', '5', 'errantes'), ch(1, 1, 'rayo', 'b'), ch(2, 2, 'deseo', 'a'), ch(3, 3, 'doce', 'b', '12', 'años en dar la vuelta'),
    ch(4, 4, 'jupiter', 'c', '1,000', 'Tierras cabrían dentro'), ch(5, 5, 'lunas', 'a', '4', 'lunas vio Galileo'),
  ],
  'jupiter/grecolatina-13-18': [
    ch(0, 1, 'errante', 'a'), ch(2, 2, 'libro', 'b'), ch(3, 3, 'doce', 'a', '12', 'años, según Cicerón'), ch(4, 4, 'jupiter', 'c', '9.9', 'horas dura su día'), ch(5, 5, 'lunas', 'b'),
  ],
  'orion/china-8-12': [
    ch(0, 0, 'rollo', 'a'), ch(1, 1, 'escudos', 'b'), ch(2, 3, 'marias', 'a', '參', 'Shen quiere decir «tres»'), ch(4, 4, 'subebaja', 'b'), ch(5, 5, 'libro', 'a'),
  ],
  'orion/china-13-18': [
    ch(0, 1, 'rollo', 'a'), ch(2, 2, 'escudos', 'b'), ch(3, 4, 'clima', 'a'), ch(5, 5, 'marias', 'b', '參', 'Shen, es decir, Orión'), ch(6, 6, 'subebaja', 'a'), ch(7, 7, 'cinturon', 'c'),
  ],
  'jupiter/china-8-12': [
    ch(0, 0, 'rollo', 'a'), ch(1, 1, 'doce', 'b', '12', 'años en dar la vuelta'), ch(2, 3, 'primavera', 'a'), ch(4, 4, 'libro', 'b', '歲', 'la estrella, y también la edad'), ch(5, 5, 'jupiter', 'c'),
  ],
  'jupiter/china-13-18': [
    ch(0, 0, 'rollo', 'a'), ch(1, 1, 'errante', 'b', '12', 'años en dar la vuelta'), ch(2, 2, 'doce', 'a', '歲', 'la estrella, y también la edad'), ch(3, 3, 'primavera', 'b'),
    ch(4, 4, 'jupiter', 'c'), ch(5, 5, 'lunas', 'a'),
  ],
  'luna/china-8-12': [
    ch(0, 1, 'elixir', 'a'), ch(2, 2, 'mortero', 'b'), ch(3, 3, 'fases', 'a'), ch(4, 4, 'rover', 'c', '2013', 'llegó Yutu a la Luna'), ch(5, 5, 'oculta', 'b'),
  ],
  'luna/china-13-18': [
    ch(0, 0, 'soles', 'a', '10', 'soles, y un arquero'), ch(1, 1, 'elixir', 'b'), ch(2, 3, 'mortero', 'a'), ch(4, 4, 'oculta', 'c'), ch(5, 6, 'rover', 'b', '2019', 'primera vez en la cara oculta'),
  ],
  'jupiter/babilonica-8-12': [
    ch(0, 0, 'ciudad', 'a'), ch(1, 1, 'pala', 'b', '50', 'nombres para Marduk'), ch(2, 2, 'grados', 'a', '360', 'grados, herencia suya'), ch(3, 4, 'trapecio', 'b', '+1,400', 'años antes que Oxford'), ch(5, 5, 'reloj', 'a', '60', 'minutos y segundos'),
  ],
  'jupiter/babilonica-13-18': [
    ch(0, 1, 'ciudad', 'a', '50', 'nombres para Marduk'), ch(2, 2, 'grados', 'b', '360', 'grados, herencia suya'), ch(3, 3, 'trapecio', 'a'), ch(4, 5, 'libro', 'b', '+1,400', 'años antes que Oxford'), ch(6, 6, 'reloj', 'a', '60', 'la base de su sistema'),
  ],
  'pleyades/maori-8-12': [
    ch(0, 1, 'amanecer', 'a'), ch(2, 3, 'nueve', 'b', '7 o 9', 'estrellas'), ch(4, 4, 'clima', 'a'), ch(5, 5, 'deseo', 'b'), ch(6, 7, 'mundo', 'a', '2022', 'primer día festivo'),
  ],
  'pleyades/maori-13-18': [
    ch(0, 1, 'amanecer', 'a'), ch(2, 2, 'clima', 'b'), ch(3, 3, 'deseo', 'a'), ch(4, 5, 'mundo', 'b', '7 o 9', 'estrellas: «ambas»'), ch(6, 6, 'lupa', 'c'),
  ],
  'orion/seri-8-12': [
    ch(0, 1, 'costa', 'a'), ch(2, 2, 'venado', 'b'), ch(3, 3, 'borrego', 'a'), ch(4, 5, 'berrendo', 'b'), ch(6, 6, 'marias', 'n'),
  ],
  'orion/seri-13-18': [
    ch(0, 1, 'costa', 'a'), ch(2, 2, 'libro', 'b'), ch(3, 3, 'berrendo', 'a'), ch(4, 4, 'venado', 'b'), ch(5, 5, 'lupa', 'a'), ch(6, 6, 'marias', 'n'),
  ],
};
