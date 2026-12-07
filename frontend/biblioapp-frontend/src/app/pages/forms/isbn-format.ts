// Tamaño de cada bloque entre guiones
const GRUPOS_ISBN_13 = [3, 1, 2, 6, 1]; // 978-0-00-000002-8
const GRUPOS_ISBN_10 = [1, 2, 6, 1]; // 0-00-000002-X

/**
 * Separa con guiones un ISBN mientras se escribe. Los de 13 empiezan con 978 o 979;
 * el resto se trata como de 10. Descarta lo que no sea dígito (o la X final de los de 10).
 */
export function formatIsbn(texto: string): string {
  const limpio = texto.toUpperCase().replace(/[^\dX]/g, '');
  // "9" y "97" todavía pueden ser el inicio de 978/979: no se separan antes de tiempo
  const grupos = /^(9$|97$|97[89])/.test(limpio) ? GRUPOS_ISBN_13 : GRUPOS_ISBN_10;
  const caracteres = limpio.match(grupos === GRUPOS_ISBN_10 ? /^\d{0,9}[\dX]?/ : /^\d{0,13}/)[0];

  const bloques: string[] = [];
  let inicio = 0;
  for (const tamano of grupos) {
    if (inicio >= caracteres.length) break;
    bloques.push(caracteres.slice(inicio, inicio + tamano));
    inicio += tamano;
  }

  // El guion aparece recién al escribir el siguiente carácter, así se puede borrar sin trabarse
  return bloques.join('-');
}
