// What SuggestInput offers while typing: a fixed list per type + what was used before.

import { fold } from 'data/quests.js';

const SUPERMARKET = `
Leche|Leche descremada|Leche deslactosada|Leche en polvo|Leche de almendras|Yogur|Yogur bebible|Yogur griego|Manteca|Margarina|Crema de leche|Dulce de leche|Queso cremoso|Queso rallado|Queso crema|Queso en fetas|Muzzarella|Ricota|Huevos
Pan|Pan lactal|Pan rallado|Pan de hamburguesa|Pan de panchos|Pan árabe|Facturas|Tostadas|Galletitas|Galletitas de agua|Galletitas dulces|Bizcochitos|Grisines|Tapas de empanadas|Tapas de tarta|Rapiditas|Prepizza
Yerba|Café|Café molido|Té|Té verde|Mate cocido|Azúcar|Edulcorante|Cacao|Mermelada|Miel|Granola|Avena|Cereales|Barritas de cereal
Arroz|Arroz integral|Fideos|Fideos tallarines|Ñoquis|Ravioles|Polenta|Harina 0000|Harina leudante|Harina integral|Maicena|Levadura|Polvo de hornear|Lentejas|Garbanzos|Porotos|Arvejas|Choclo en lata|Puré de tomate|Salsa de tomate|Tomate en lata|Atún|Caballa|Sardinas|Aceitunas|Sopa instantánea|Caldo en cubos|Puré instantáneo|Gelatina|Flan|Premezcla sin TACC
Aceite|Aceite de oliva|Vinagre|Aceto balsámico|Sal|Sal gruesa|Pimienta|Orégano|Pimentón|Ají molido|Comino|Provenzal|Canela|Esencia de vainilla|Mayonesa|Ketchup|Mostaza|Salsa golf|Salsa de soja
Papa|Batata|Cebolla|Cebolla de verdeo|Cebolla morada|Ajo|Tomate|Tomate cherry|Lechuga|Rúcula|Espinaca|Acelga|Zanahoria|Morrón|Zapallo|Zapallito|Zucchini|Berenjena|Brócoli|Coliflor|Repollo|Pepino|Remolacha|Choclo|Apio|Puerro|Champiñones|Perejil|Albahaca|Cilantro|Jengibre|Palta
Banana|Manzana|Naranja|Mandarina|Limón|Pera|Durazno|Ciruela|Uvas|Frutillas|Arándanos|Kiwi|Ananá|Melón|Sandía|Pomelo|Mango|Frutos secos|Nueces|Almendras|Maní|Pasas de uva
Carne picada|Milanesas|Bife de chorizo|Asado|Vacío|Nalga|Pollo|Pechuga de pollo|Patamuslo|Cerdo|Bondiola|Chorizos|Morcilla|Salchichas|Hamburguesas|Pescado|Merluza|Jamón cocido|Jamón crudo|Salame|Mortadela|Panceta|Paleta|Tofu
Papas congeladas|Verduras congeladas|Medallones de pollo|Pizza congelada|Helado|Hielo
Agua|Agua con gas|Soda|Gaseosa|Coca-Cola|Sprite|Jugo|Jugo en polvo|Cerveza|Vino tinto|Vino blanco|Fernet|Aperitivo|Agua tónica
Papas fritas|Palitos salados|Chocolate|Alfajores|Caramelos|Chicles|Turrón|Pochoclo
Papel higiénico|Rollo de cocina|Servilletas|Pañuelos descartables|Detergente|Lavandina|Jabón líquido para ropa|Jabón en polvo|Suavizante|Quitamanchas|Limpiador de piso|Limpiavidrios|Desengrasante|Desodorante de ambiente|Insecticida|Espirales|Esponja|Virulana|Trapo de piso|Rejilla|Bolsas de residuos|Bolsas de freezer|Papel aluminio|Papel film|Papel manteca|Guantes de goma|Escoba|Fósforos|Velas|Pilas|Lamparita|Carbón
Shampoo|Acondicionador|Crema de enjuague|Jabón de tocador|Jabón líquido|Pasta dental|Cepillo de dientes|Hilo dental|Enjuague bucal|Desodorante|Crema corporal|Protector solar|Algodón|Hisopos|Toallitas femeninas|Protectores diarios|Tampones|Máquina de afeitar|Espuma de afeitar|Repelente
Alimento para perro|Alimento para gato|Piedritas para gato|Pañales|Toallitas húmedas
`.trim().split(/[|\n]/);

const BY_TYPE = {
  supermercado: SUPERMARKET,
};

// Item texts used in earlier quests of a type, the most used first
export function learnedItems(quests, type) {
  const used = new Map();
  for (const quest of quests) {
    if (quest.type !== type) continue;
    for (const { text } of quest.items) {
      const entry = used.get(fold(text));
      if (entry) entry.count++;
      else used.set(fold(text), { text, count: 1 });
    }
  }
  return [...used.values()].sort((a, b) => b.count - a.count).map(entry => entry.text);
}

// 0: starts with the query, 1: a word starts with it, 2: contains it, -1: no match
function rank(text, query) {
  const value = fold(text);
  if (value.startsWith(query)) return 0;
  if (value.includes(' ' + query)) return 1;
  return value.includes(query) ? 2 : -1;
}

// learned: see learnedItems. exclude: texts that are already on the list.
export function suggest(query, { type, learned = [], exclude = [], limit = 6 }) {
  const q = fold(query);
  if (!q) return [];
  const seen = new Set(exclude.map(fold));
  return [...learned, ...(BY_TYPE[type] || [])]
    .filter(text => {
      const key = fold(text);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map(text => ({ text, rank: rank(text, q) }))
    .filter(entry => entry.rank >= 0)
    .sort((a, b) => a.rank - b.rank) // stable: the learned ones stay first
    .slice(0, limit)
    .map(entry => entry.text);
}
