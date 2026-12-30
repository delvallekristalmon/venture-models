// HELD-OUT synthetic set, written AFTER the rules in iluu.mjs were tuned on corpus.mjs, and never tuned against.
// Same fictional workshop, new period, deliberately different phrasings. Invented data only.
// [ts, source, channel, author, text, to, label]  label: 'D:Hxx' decision, 'W:Hxx' reason, 'N' not a decision
const H = [
  ['2026-12-01T09:00', 'whatsapp', 'wa:taller', 'chuy', 'Bueno, ya está, las bisagras de los portones las ponemos de 4 pulgadas de hoy en adelante', null, 'D:H01'],
  ['2026-12-01T09:03', 'whatsapp', 'wa:taller', 'beto', 'sí jefe, las de 3 se vencían con el peso', null, 'W:H01'],
  ['2026-12-02T10:00', 'email', 'email', 'kevin', "Subject: Primer. Final call: we're moving all primer purchases to Recubrimientos Cumbres, their primer cured faster in Tere's test.", ['ramiro', 'lupita', 'tere'], 'D:H02'],
  ['2026-12-03T12:00', 'whatsapp', 'wa:ventas', 'marisol', 'Acordamos con Don Ramiro que las rejas de catálogo ya no se cotizan a la medida', null, 'D:H03'],
  ['2026-12-03T12:04', 'whatsapp', 'wa:ventas', 'ramiro', 'así es, porque se nos iba medio día midiendo', null, 'W:H03'],
  ['2026-12-04T19:00', 'voice', 'voice', 'ramiro', 'Nota de voz (transcrita): Chuy, decidí que el compresor se revisa cada lunes antes de arrancar, porque el mes pasado se nos quemó el motor por falta de aceite.', ['chuy'], 'D:H04'],
  ['2026-12-05T11:00', 'sheet', 'sheet:Precios 2026', 'lupita', "Hoja 'Precios 2026', fila 'Reja ventana 1.2m': precio cambió de lista A a lista B. Comentario: los clientes de mayoreo ya compran más de 50 piezas al mes", null, 'D:H05'],
  ['2026-12-08T09:30', 'whatsapp', 'wa:compras', 'kevin', 'From now on we order PTR in full bundles only', null, 'D:H06'],
  ['2026-12-08T09:33', 'whatsapp', 'wa:compras', 'lupita', 'sí, since the mill gives a better price on bundles', null, 'W:H06'],
  ['2026-12-09T17:00', 'whatsapp', 'wa:general', 'ramiro', 'Ya se decidió: vacaciones de diciembre del 23 al 2 de enero, taller cerrado', null, 'D:H07'],
  ['2026-12-09T17:02', 'whatsapp', 'wa:general', 'ramiro', 'porque casi no hay pedidos esas fechas y así todos descansan juntos', null, 'W:H07'],
  ['2026-12-10T08:00', 'whatsapp', 'wa:taller', 'tere', 'Las piezas para Ridgeline se inspeccionan al 100%, ya no por muestreo', null, 'D:H08'],
  ['2026-12-10T08:05', 'whatsapp', 'wa:taller', 'tere', 'the client rejected a pallet in October because of burrs', null, 'W:H08'],
  ['2026-12-11T10:00', 'email', 'email', 'ana', 'Asunto: Caja chica. Lupita, quedamos en que los gastos de caja chica se registran cada viernes y no a fin de mes, así cuadramos la conciliación más fácil.', ['lupita'], 'D:H09'],
  ['2026-12-12T13:00', 'whatsapp', 'wa:ventas', 'marisol', 'Ok, entonces los portones automáticos los vendemos solo con instalación incluida', null, 'D:H10'],
  ['2026-12-12T13:06', 'whatsapp', 'wa:ventas', 'ramiro', 'es que sin instalación nos culpan de todo cuando falla el motor', null, 'W:H10'],
  ['2026-12-14T09:00', 'whatsapp', 'wa:compras', 'ramiro', 'Vamos con Soldaduras del Golfo también para el gas', null, 'D:H11'],
  ['2026-12-14T09:02', 'whatsapp', 'wa:compras', 'kevin', 'va, porque nos hacen precio por volumen con el alambre', null, 'W:H11'],
  ['2026-12-15T08:00', 'whatsapp', 'wa:general', 'lupita', 'A partir de enero, los pedidos se capturan en la hoja compartida y no en la libreta', null, 'D:H12'],
  ['2026-12-15T08:01', 'whatsapp', 'wa:general', 'lupita', 'porque la libreta se perdió dos veces', null, 'W:H12'],
  ['2026-12-16T15:00', 'email', 'email', 'kevin', 'Subject: Ridgeline pricing. Agreed: Ridgeline quotes go out in USD with a 15-day validity, because of the exchange rate swings.', ['ramiro', 'lupita', 'chuy'], 'D:H13'],
  ['2026-12-17T18:00', 'voice', 'voice', 'tere', 'Nota de voz (transcrita): Beto, a partir de hoy todas las soldaduras de rejas se limpian con carda antes de pintura, para que la pintura agarre parejo.', ['beto'], 'D:H14'],
  // hard negatives
  ['2026-12-01T16:00', 'whatsapp', 'wa:compras', 'lupita', '¿Entonces sí vamos con Cumbres para el primer?', null, 'N'],
  ['2026-12-02T08:00', 'whatsapp', 'wa:taller', 'chuy', 'Yo digo que de aquí en adelante revisemos el compresor, ¿cómo ven?', null, 'N'],
  ['2026-12-04T10:00', 'whatsapp', 'wa:compras', 'kevin', 'We might switch to bundles for PTR, waiting on the mill', null, 'N'],
  ['2026-12-05T17:00', 'whatsapp', 'wa:taller', 'beto', 'Ya quedó el portón de la señora Treviño', null, 'N'],
  ['2026-12-06T12:00', 'whatsapp', 'wa:ventas', 'marisol', 'El de Ridgeline dice que a partir de enero cambian de comprador', null, 'N'],
  ['2026-12-07T09:00', 'whatsapp', 'wa:general', 'lupita', 'No sé si ya no vamos a usar la libreta', null, 'N'],
  ['2026-12-07T07:30', 'whatsapp', 'wa:general', 'ramiro', 'Desde hoy está cerrada la calle de enfrente por obra', null, 'N'],
  ['2026-12-09T08:00', 'sheet', 'sheet:Inventario', 'beto', "Hoja 'Inventario', fila 'Lámina cal 14 existencia': cambió de 60 a 45", null, 'N'],
  ['2026-12-11T11:00', 'whatsapp', 'wa:general', 'chuy', 'Recuerden que ya no hay café, alguien traiga', null, 'N'],
  ['2026-12-13T10:00', 'whatsapp', 'wa:general', 'ramiro', 'Lo de las vacaciones lo vemos la otra semana', null, 'N'],
  ['2026-12-16T09:00', 'whatsapp', 'wa:compras', 'lupita', 'Did Ramiro approve the USD quotes yet?', null, 'N'],
  ['2026-12-18T12:00', 'whatsapp', 'wa:compras', 'lupita', 'Kevin dice que Soldaduras del Golfo ya no tiene microalambre de 0.035', null, 'N'],
  ['2026-12-03T14:00', 'whatsapp', 'wa:general', 'beto', 'Buenos días', null, 'N'],
  ['2026-12-10T14:00', 'whatsapp', 'wa:taller', 'chuy', 'Va, ahorita voy', null, 'N'],
];
export const HELDOUT_QUESTIONS = [
  ['H01', 'en', 'Why are the gate hinges 4 inches now?'],
  ['H02', 'es', '¿Por qué el primer se compra con Cumbres?'],
  ['H03', 'en', "Why don't we quote catalog window guards to measure?"],
  ['H04', 'en', 'Why is the compressor checked every Monday?'],
  ['H05', 'es', '¿Por qué la reja de ventana pasó a lista B?'],
  ['H06', 'es', '¿Por qué el PTR se pide por paquete completo?'],
  ['H07', 'en', 'Why is the shop closed from Dec 23 to Jan 2?'],
  ['H08', 'es', '¿Por qué las piezas de Ridgeline se inspeccionan al 100%?'],
  ['H09', 'en', 'Why is petty cash recorded every Friday?'],
  ['H10', 'en', 'Why do we only sell automatic gates with installation?'],
  ['H11', 'es', '¿Por qué el gas también es de Soldaduras del Golfo?'],
  ['H12', 'en', 'Why are orders entered in the shared sheet instead of the notebook?'],
  ['H13', 'es', '¿Por qué las cotizaciones de Ridgeline van en dólares?'],
  ['H14', 'en', 'Why are welds brushed before painting?'],
];
export function buildHeldout() {
  const sorted = [...H].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const messages = sorted.map(([ts, source, channel, author, text, to], i) => ({ id: 'X' + String(i + 1).padStart(3, '0'), ts, source, channel, author, to, cell: null, text, lang: /\b(the|we|why|because|is|are|for|from|our|since)\b/i.test(text) ? 'en' : 'es' }));
  const gold = {};
  sorted.forEach(([, , , , , , label], i) => {
    if (label === 'N') return;
    const [kind, id] = label.split(':');
    gold[id] = gold[id] || { id, decisionMsg: null, whyMsg: null };
    if (kind === 'D') gold[id].decisionMsg = messages[i].id; else gold[id].whyMsg = messages[i].id;
  });
  // decisions whose reason sits inside the decision message itself (or has no explicit reason message)
  for (const g of Object.values(gold)) if (!g.whyMsg) g.whyMsg = g.decisionMsg;
  const questions = HELDOUT_QUESTIONS.map(([id, lang, text]) => ({ id: 'Q' + id, lang, text, gold: id, goldSource: gold[id].whyMsg }));
  return { messages, gold: Object.values(gold), questions, hardNegatives: sorted.filter(x => x[6] === 'N').length };
}
