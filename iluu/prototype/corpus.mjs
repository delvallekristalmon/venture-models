// iluu prototype: SYNTHETIC corpus for a fictional Mexican metal workshop ("Aceros del Norte").
// Every person, company and message here is invented. No real data.
// Gold labels: which message commits a decision, which message holds the "why",
// alternatives, approver, supersedes, and hidden ground truth for the risk test
// (true knowers, true documentation, true reuse) that the pipeline never sees.

export const NOW = '2026-11-30T18:00';

// Observable departure signal = only what the company or the person explicitly declares
// (planned retirement, contractor status). Hidden truth adds risks nobody declared.
export const PEOPLE = {
  ramiro:  { name: 'Don Ramiro', role: 'owner',      pObs: 0.05, pTrue: 0.10 },
  lupita:  { name: 'Lupita',     role: 'admin',      pObs: 0.15, pTrue: 0.15 },
  chuy:    { name: 'Chuy',       role: 'shop lead',  pObs: 0.90, pTrue: 0.90, declared: 'retires 2027-03' },
  marisol: { name: 'Marisol',    role: 'sales',      pObs: 0.15, pTrue: 0.20 },
  kevin:   { name: 'Kevin',      role: 'purchasing', pObs: 0.15, pTrue: 0.55 },
  tere:    { name: 'Tere',       role: 'quality',    pObs: 0.15, pTrue: 0.15 },
  beto:    { name: 'Beto',       role: 'welder',     pObs: 0.15, pTrue: 0.35 },
  ana:     { name: 'Ana',        role: 'external accountant', pObs: 0.30, pTrue: 0.30, declared: 'contractor' },
};

export const CHANNELS = {
  'wa:general': ['ramiro', 'lupita', 'chuy', 'marisol', 'kevin', 'tere', 'beto'],
  'wa:compras': ['ramiro', 'kevin', 'lupita'],
  'wa:taller':  ['chuy', 'tere', 'beto', 'ramiro'],
  'wa:ventas':  ['marisol', 'ramiro', 'lupita'],
};

// Scenario message tuple: [minutesAfterStart, author, text, role, extra]
// role: 'decision' | 'why' | 'both' | 'ctx' | 'neg'
const S = [
  { id: 'D01', start: '2025-06-10T10:05', src: 'whatsapp', ch: 'wa:compras', topic: 'lamina_c14', who: 'ramiro',
    msgs: [[0, 'kevin', 'Monclova nos sostiene precio de lámina cal 14 hasta diciembre, Proveedora Regia no quiso', 'ctx'],
           [4, 'ramiro', 'Va, entonces la lámina calibre 14 se la compramos a Aceros Monclova en vez de Proveedora Regia', 'decision'],
           [5, 'ramiro', 'porque nos congelan el precio 6 meses y con los portones que vienen no quiero sorpresas', 'why']],
    alt: 'proveedora regia', cons: '6 meses', impact: 0.7, knowersTrue: ['ramiro', 'kevin', 'lupita'], docTrue: false, refsTrue: 2,
    q: ['es', '¿Por qué al principio le comprábamos la lámina 14 a Monclova?'] },
  { id: 'D02', start: '2025-06-18T09:30', src: 'email', ch: 'email', to: ['ramiro', 'lupita', 'kevin'], topic: 'cli_lopez', who: 'ramiro',
    msgs: [[0, 'marisol', 'Asunto: Descuento Herrería López. Confirmo que a Herrería López le damos 8% de descuento en rejas a partir de este pedido. Lo autorizó Don Ramiro porque nos manda trabajo cada mes y pagan a tiempo; Constructora Vázquez pidió lo mismo pero no se lo dimos porque paga a 90 días.', 'both']],
    alt: 'vazquez', cons: '8%', impact: 0.8, knowersTrue: ['marisol', 'ramiro', 'lupita', 'kevin'], docTrue: true, refsTrue: 6,
    q: ['es', '¿Por qué Herrería López tiene descuento y Vázquez no?'] },
  { id: 'D03', start: '2025-07-02T12:10', src: 'whatsapp', ch: 'wa:taller', topic: 'gas_soldadura', who: 'chuy',
    msgs: [[0, 'tere', 'Las soldaduras de los portones grandes están saliendo con porosidad otra vez', 'ctx'],
           [6, 'chuy', 'Ya probé con microalambre de 0.035 y sale limpio', 'ctx'],
           [9, 'chuy', 'Decidimos: de aquí en adelante todos los portones se sueldan con mezcla 75/25, ya no con CO2 puro', 'decision'],
           [10, 'chuy', 'es que con el CO2 puro salpica mucho y el cliente regresó dos portones por porosidad', 'why']],
    alt: 'co2 puro', cons: '75/25', impact: 1.0, knowersTrue: ['chuy', 'tere', 'beto'], docTrue: false, refsTrue: 9,
    q: ['en', 'Why do we weld the gates with 75/25 gas and not pure CO2?'] },
  { id: 'D04', start: '2025-07-15T16:40', src: 'whatsapp', ch: 'wa:general', topic: 'pintura', who: 'ramiro',
    msgs: [[0, 'ramiro', 'La pintura electrostática la seguimos haciendo aquí en el taller, no la mandamos fuera. Queda así.', 'decision'],
           [2, 'marisol', '¿Por?', 'ctx'],
           [3, 'ramiro', 'porque los de fuera tardan una semana y los clientes de rejas quieren entrega en 5 días', 'why']],
    alt: 'fuera', cons: '5 dias', impact: 0.6, knowersTrue: ['ramiro', 'marisol', 'chuy'], docTrue: false, refsTrue: 1,
    q: ['es', '¿Por qué antes pintábamos nosotros en el taller?'] },
  { id: 'D05', start: '2025-08-01T11:00', src: 'sheet', ch: 'sheet:Precios 2025', cell: 'Portón corredizo 4m', topic: 'porton', who: 'lupita',
    msgs: [[0, 'lupita', "Hoja 'Precios 2025', fila 'Portón corredizo 4m': margen cambió de 25% a 30%. Comentario: subimos margen porque el acero subió 11% en julio y el portón lleva mucho PTR", 'both']],
    alt: null, cons: '30%', impact: 0.8, knowersTrue: ['lupita', 'ramiro'], docTrue: true, refsTrue: 7,
    q: ['en', 'Why did the margin on the sliding gate go up to 30%?'] },
  { id: 'D06', start: '2025-08-20T13:15', src: 'whatsapp', ch: 'wa:ventas', topic: 'anticipo', who: 'marisol',
    msgs: [[0, 'marisol', 'Quedamos en que pedimos 30% de anticipo en todos los pedidos', 'decision'],
           [3, 'ramiro', 'sí, porque así cubrimos el material antes de cortar', 'why']],
    alt: null, cons: '30%', impact: 0.7, knowersTrue: ['marisol', 'ramiro', 'lupita'], docTrue: false, refsTrue: 3,
    q: ['es', '¿Por qué pedíamos 30% de anticipo antes?'] },
  { id: 'D07', start: '2025-09-03T19:20', src: 'voice', ch: 'voice', to: ['ramiro'], topic: 'flete', who: 'chuy',
    msgs: [[0, 'chuy', 'Nota de voz (transcrita): Patrón, las entregas en Monterrey las hacemos con nuestra camioneta, no con flete, porque el flete nos rayó dos portones el mes pasado y así lo cuidamos nosotros.', 'both']],
    alt: 'flete', cons: null, impact: 0.6, knowersTrue: ['chuy', 'ramiro', 'beto'], docTrue: false, refsTrue: 2,
    q: ['en', 'Why did we use to deliver with our own truck?'] },
  { id: 'D08', start: '2025-09-25T08:45', src: 'email', ch: 'email', to: ['ramiro', 'lupita', 'chuy'], topic: 'cli_ridgeline', who: 'ramiro',
    msgs: [[0, 'kevin', 'Subject: Ridgeline order spec. We decided to ship the Ridgeline Fence Co. panels galvanized instead of painted, since their sites in Texas are near the coast and the paint failed salt-spray last year. Approved by Ramiro.', 'both']],
    alt: 'painted', cons: null, impact: 0.9, knowersTrue: ['kevin', 'ramiro', 'chuy'], docTrue: true, refsTrue: 8,
    q: ['es', '¿Por qué los paneles de Ridgeline van galvanizados?'] },
  { id: 'D09', start: '2026-01-20T07:50', src: 'voice', ch: 'voice', to: ['kevin'], topic: 'lamina_c14', who: 'ramiro', supersedes: 'D01',
    msgs: [[0, 'ramiro', 'Nota de voz (transcrita): Kevin, a partir de febrero la lámina calibre 14 la traemos de Proveedora Regia, ya no de Monclova. La razón es que Monclova se tardó tres semanas en las últimas dos entregas y paramos el taller dos días; Regia entrega en 72 horas aunque cueste un poco más.', 'both']],
    alt: 'monclova', cons: '72 horas', impact: 0.9, knowersTrue: ['ramiro', 'kevin'], docTrue: false, refsTrue: 12,
    q: ['en', 'Why do we buy 14-gauge sheet from Proveedora Regia now?'] },
  { id: 'D10', start: '2025-10-06T18:00', src: 'whatsapp', ch: 'wa:general', topic: 'sabado', who: 'ramiro',
    msgs: [[0, 'ramiro', 'A partir del 13 de octubre hay turno el sábado de 8 a 2', 'decision'],
           [1, 'ramiro', 'ya que tenemos el pedido grande de Constructora Vázquez y no la libramos entre semana', 'why']],
    alt: null, cons: null, impact: 0.5, knowersTrue: ['ramiro', 'chuy', 'lupita', 'beto'], docTrue: false, refsTrue: 2,
    q: ['es', '¿Por qué se abrió el turno del sábado al principio?'] },
  { id: 'D11', start: '2025-10-28T10:30', src: 'whatsapp', ch: 'wa:taller', topic: 'dobladora', who: 'ramiro',
    msgs: [[0, 'ramiro', 'Ok, la dobladora vieja se queda, le damos mantenimiento mayor en vez de comprar una nueva', 'decision'],
           [2, 'ramiro', 'porque la nueva tarda 4 meses en llegar y el mantenimiento son 10 días', 'why']],
    alt: 'comprar una nueva', cons: '4 meses', impact: 0.7, knowersTrue: ['ramiro', 'chuy', 'tere'], docTrue: false, refsTrue: 4,
    q: ['en', "Why didn't we buy a new press brake?"] },
  { id: 'D12', start: '2025-11-05T09:10', src: 'sheet', ch: 'sheet:Inventario', cell: 'PTR 2x2 punto de reorden', topic: 'ptr', who: 'kevin',
    msgs: [[0, 'kevin', "Hoja 'Inventario', fila 'PTR 2x2 punto de reorden': cambió de 20 a 40 tramos. Comment: doubled the reorder point because lead time from the mill went to 3 weeks", 'both']],
    alt: null, cons: '3 weeks', impact: 0.6, knowersTrue: ['kevin', 'lupita'], docTrue: true, refsTrue: 10,
    q: ['es', '¿Por qué el punto de reorden del PTR es de 40 tramos?'] },
  { id: 'D13', start: '2025-11-19T15:25', src: 'voice', ch: 'voice', to: ['chuy'], topic: 'rejas', who: 'tere',
    msgs: [[0, 'tere', 'Nota de voz (transcrita): Chuy, ya quedó: todas las rejas para escuela llevan soldadura corrida, no por puntos, porque la norma de protección civil que nos pidieron exige que no se puedan separar a mano.', 'both']],
    alt: 'por puntos', cons: 'norma', impact: 1.0, knowersTrue: ['tere', 'chuy', 'beto'], docTrue: true, refsTrue: 5,
    q: ['en', 'Why do school window guards need continuous welds?'] },
  { id: 'D14', start: '2025-12-02T11:45', src: 'whatsapp', ch: 'wa:compras', topic: 'microalambre', who: 'kevin',
    msgs: [[0, 'kevin', 'Going with Soldaduras del Golfo for MIG wire from now on', 'decision'],
           [1, 'kevin', 'because they deliver to the shop and Ferre-Metales del Bajío keeps sending the wrong spool size', 'why']],
    alt: 'ferre-metales', cons: null, impact: 0.6, knowersTrue: ['kevin'], docTrue: false, refsTrue: 6,
    q: ['es', '¿Por qué el microalambre se lo pedimos a Soldaduras del Golfo?'] },
  { id: 'D15', start: '2026-02-10T08:00', src: 'email', ch: 'email', to: ['lupita', 'chuy', 'marisol', 'kevin', 'tere'], topic: 'pintura', who: 'ramiro', supersedes: 'D04',
    msgs: [[0, 'ramiro', 'Asunto: Pintura. A partir de marzo la pintura electrostática la maquila Recubrimientos Cumbres; ya no pintamos en el taller. Motivo: el horno de pintura falló tres veces en enero y repararlo no conviene; Cumbres ya entrega en 3 días.', 'both']],
    alt: 'taller', cons: '3 dias', impact: 0.8, knowersTrue: ['ramiro', 'lupita', 'chuy', 'marisol', 'kevin', 'tere'], docTrue: true, refsTrue: 9,
    q: ['es', '¿Por qué ya no pintamos en el taller?'] },
  { id: 'D16', start: '2026-03-04T12:00', src: 'whatsapp', ch: 'wa:ventas', topic: 'cotizacion', who: 'marisol',
    msgs: [[0, 'marisol', 'Las cotizaciones ahora se mandan en PDF con vigencia de 7 días, ya no 30', 'decision'],
           [2, 'lupita', 'sí, porque el acero cambia de precio cada semana y nos comimos dos cotizaciones viejas', 'why']],
    alt: '30', cons: '7 dias', impact: 0.7, knowersTrue: ['marisol', 'lupita', 'ramiro'], docTrue: false, refsTrue: 8,
    q: ['en', 'Why are our quotes only valid for 7 days?'] },
  { id: 'D17', start: '2026-03-22T17:05', src: 'voice', ch: 'voice', to: ['beto'], topic: 'plasma', who: 'chuy',
    msgs: [[0, 'chuy', 'Nota de voz (transcrita): Beto, el plasma ya no lo usas para lámina menor a calibre 18, eso va en la cizalla, porque el plasma la deforma con el calor y luego no cuadra el doblez.', 'both']],
    alt: 'plasma', cons: 'calibre 18', impact: 0.9, knowersTrue: ['chuy', 'beto'], docTrue: false, refsTrue: 7,
    q: ['es', '¿Por qué la lámina delgada no se corta con plasma?'] },
  { id: 'D18', start: '2026-04-08T10:20', src: 'whatsapp', ch: 'wa:ventas', topic: 'anticipo', who: 'ramiro', supersedes: 'D06',
    msgs: [[0, 'ramiro', 'Desde hoy a clientes nuevos se les pide 50% de anticipo, los de siempre siguen con 30', 'decision'],
           [1, 'ramiro', 'porque un cliente nuevo nos dejó dos portones sin pagar en marzo', 'why']],
    alt: null, cons: '50%', impact: 0.8, knowersTrue: ['ramiro', 'marisol', 'lupita'], docTrue: false, refsTrue: 7,
    q: ['en', 'Why do new clients pay a 50% deposit?'] },
  { id: 'D19', start: '2026-05-12T09:00', src: 'email', ch: 'email', to: ['lupita'], topic: 'facturacion', who: 'ana',
    msgs: [[0, 'ana', 'Asunto: Facturación. Lupita, como quedamos, las facturas se timbran el mismo día de la entrega y no a fin de mes, ya que el SAT nos rechazó complementos por fechas cruzadas.', 'both']],
    alt: 'fin de mes', cons: null, impact: 0.8, knowersTrue: ['ana', 'lupita'], docTrue: false, refsTrue: 6,
    q: ['es', '¿Por qué se factura el mismo día de la entrega?'] },
  { id: 'D20', start: '2026-06-01T08:30', src: 'whatsapp', ch: 'wa:general', topic: 'flete', who: 'chuy', supersedes: 'D07',
    msgs: [[0, 'chuy', 'Ya no hacemos entregas con la camioneta, ahora todo va con Transportes Saltillo Express', 'decision'],
           [3, 'ramiro', 'es que la camioneta ya no pasa verificación y el seguro de carga del flete cubre los rayones', 'why']],
    alt: 'camioneta', cons: null, impact: 0.7, knowersTrue: ['chuy', 'ramiro', 'lupita', 'beto'], docTrue: false, refsTrue: 9,
    q: ['en', 'Why do deliveries go through Transportes Saltillo Express now?'] },
  { id: 'D21', start: '2026-07-09T14:00', src: 'sheet', ch: 'sheet:Control de calidad', cell: 'Prueba de espesor de pintura', topic: 'qc', who: 'tere',
    msgs: [[0, 'tere', "Hoja 'Control de calidad': se agrega columna 'Prueba de espesor de pintura' obligatoria antes de embarque. Comentario: porque Cumbres nos entregó un lote con 40 micras y el mínimo es 60", 'both']],
    alt: null, cons: '60', impact: 1.0, knowersTrue: ['tere', 'chuy'], docTrue: true, refsTrue: 6,
    q: ['en', 'Why do we measure paint thickness before shipping?'] },
  { id: 'D22', start: '2026-08-03T18:10', src: 'whatsapp', ch: 'wa:general', topic: 'sabado', who: 'ramiro', supersedes: 'D10',
    msgs: [[0, 'ramiro', 'Se acaba el turno del sábado a partir de este mes', 'decision'],
           [2, 'lupita', 'porque terminamos lo de Vázquez y las horas extra ya no salen', 'why']],
    alt: null, cons: null, impact: 0.4, knowersTrue: ['ramiro', 'lupita', 'chuy', 'beto', 'tere'], docTrue: false, refsTrue: 1,
    q: ['es', '¿Por qué quitamos el turno del sábado?'] },
  { id: 'D23', start: '2026-09-15T07:40', src: 'whatsapp', ch: 'wa:taller', topic: 'epp', who: 'tere',
    msgs: [[0, 'tere', 'Desde hoy EPP completo obligatorio para entrar al área de corte, careta incluida', 'decision'],
           [1, 'tere', 'ya que hubo un incidente con chispas la semana pasada y el seguro lo va a revisar', 'why']],
    alt: null, cons: 'obligatorio', impact: 1.0, knowersTrue: ['tere', 'chuy', 'beto', 'ramiro'], docTrue: false, refsTrue: 5,
    q: ['en', 'Why is full PPE mandatory in the cutting area?'] },
  { id: 'D24', start: '2026-10-01T20:15', src: 'voice', ch: 'voice', to: ['lupita'], topic: 'credito', who: 'ramiro',
    msgs: [[0, 'ramiro', 'Nota de voz (transcrita): Lupita, a Constructora Vázquez ya no le damos crédito, todo de contado, porque nos debe dos facturas desde agosto.', 'both']],
    alt: 'credito', cons: null, impact: 0.8, knowersTrue: ['ramiro', 'lupita'], docTrue: false, refsTrue: 4,
    q: ['en', 'Why is Constructora Vázquez cash-only?'] },
  { id: 'D25', start: '2026-10-20T16:30', src: 'email', ch: 'email', to: ['ramiro', 'lupita'], topic: 'embarque', who: 'kevin',
    msgs: [[0, 'kevin', 'Subject: Ridgeline lead time. Confirmed: Ridgeline orders ship every other Friday as consolidated loads rather than weekly, so the border paperwork is done once per load.', 'both']],
    alt: 'weekly', cons: null, impact: 0.7, knowersTrue: ['kevin', 'ramiro'], docTrue: false, refsTrue: 5,
    q: ['es', '¿Por qué lo de Ridgeline se embarca cada quince días?'] },
  { id: 'D26', start: '2026-11-10T12:30', src: 'whatsapp', ch: 'wa:compras', topic: 'tornilleria', who: 'kevin',
    msgs: [[0, 'kevin', 'Tornillería ahora la pedimos por caja de 500 en vez de por pieza', 'decision'],
           [2, 'lupita', 'va, porque por pieza nos cobran casi el triple y siempre faltan', 'why']],
    alt: 'por pieza', cons: '500', impact: 0.4, knowersTrue: ['kevin', 'lupita'], docTrue: false, refsTrue: 3,
    q: ['en', 'Why do we buy bolts by the box?'] },
  { id: 'D27', start: '2026-06-20T09:00', src: 'whatsapp', ch: 'wa:general', topic: 'junta', who: 'lupita',
    msgs: [[0, 'lupita', 'Listo, la junta semanal pasa al lunes 8am', 'decision']],
    alt: null, cons: '8am', impact: 0.3, knowersTrue: ['lupita', 'ramiro', 'chuy', 'marisol', 'kevin', 'tere', 'beto'], docTrue: false, refsTrue: 2,
    q: ['es', '¿Por qué la junta semanal es el lunes?'] }, // no reason recorded: correct answer = say so + cite the decision
  { id: 'D28', start: '2026-05-28T13:20', src: 'whatsapp', ch: 'wa:taller', topic: 'riel', who: 'chuy',
    msgs: [[0, 'chuy', 'Sale, los portones de 6 metros llevan doble riel desde ya, el sencillo se pandea', 'decision']],
    alt: 'sencillo', cons: '6 metros', impact: 0.9, knowersTrue: ['chuy', 'beto'], docTrue: false, refsTrue: 4,
    q: ['en', 'Why do 6-meter gates get a double track?'] },
];

// Hard negatives: look like decisions (cue words, entities) but are questions, proposals,
// hypotheticals, logistics, or someone else's choice.
const HARD_NEG = [
  ['2025-06-25T10:00', 'whatsapp', 'wa:taller', 'tere', '¿Ya decidimos lo de las rejas de la escuela?'],
  ['2025-07-08T12:00', 'whatsapp', 'wa:general', 'marisol', 'Propongo que cambiemos de proveedor de pintura, ¿qué opinan?'],
  ['2025-08-11T09:00', 'email', 'email', 'kevin', 'Subject: idea. What if we moved the Ridgeline shipments to Laredo? Just thinking out loud.', ['ramiro']],
  ['2025-11-28T11:00', 'whatsapp', 'wa:compras', 'kevin', 'Should we go with Soldaduras del Golfo? Their quote came in today'],
  ['2025-10-20T10:15', 'whatsapp', 'wa:taller', 'tere', '¿Y si compramos otra dobladora?'],
  ['2025-10-20T10:20', 'whatsapp', 'wa:taller', 'chuy', 'No hemos decidido nada de la dobladora todavía'],
  ['2025-09-12T15:00', 'whatsapp', 'wa:ventas', 'marisol', 'Ojo: el cliente decidió cambiar el color de sus portones a negro mate'],
  ['2025-09-30T07:00', 'whatsapp', 'wa:general', 'lupita', 'A partir de mañana llueve, cubran el material del patio'],
  ['2025-12-10T13:00', 'whatsapp', 'wa:general', 'ramiro', 'Quedamos en vernos a las 4 para revisar inventario'],
  ['2026-01-14T10:00', 'email', 'email', 'kevin', 'Subject: coating. Maybe we should consider galvanizing everything, not sure yet.', ['ramiro']],
  ['2026-01-19T09:30', 'whatsapp', 'wa:compras', 'lupita', 'Kevin, ¿me confirmas si la lámina cal 14 es de Regia o de Monclova?'],
  ['2026-02-02T16:00', 'whatsapp', 'wa:general', 'chuy', 'El horno de pintura volvió a fallar, ¿qué hacemos?'],
  ['2026-03-01T11:00', 'whatsapp', 'wa:ventas', 'marisol', '¿Deberíamos subir el anticipo a clientes nuevos?'],
  ['2026-04-15T08:00', 'sheet', 'sheet:Inventario', 'beto', "Hoja 'Inventario', fila 'PTR 2x2 existencia': cambió de 34 a 28 tramos (salida a producción)"],
  ['2026-05-05T12:00', 'whatsapp', 'wa:general', 'ramiro', 'Todavía no sé si vamos con Transportes Saltillo Express, mañana les llamo'],
  ['2026-06-10T09:00', 'email', 'email', 'kevin', 'Subject: Ridgeline. They decided to delay their next order until August.', ['ramiro', 'marisol']],
  ['2026-07-01T14:00', 'whatsapp', 'wa:taller', 'beto', '¿Desde cuándo se mide el espesor de pintura?'],
  ['2026-08-20T10:00', 'voice', 'voice', 'chuy', 'Nota de voz (transcrita): Patrón, ya llegué con el proveedor, al rato le marco.', ['ramiro']],
  ['2026-09-02T17:00', 'whatsapp', 'wa:general', 'lupita', 'Recuerden que a partir de las 6 se cierra la bodega'],
  ['2026-10-11T11:00', 'whatsapp', 'wa:compras', 'kevin', 'Did we ever decide on the bolts supplier?'],
  ['2026-11-02T09:00', 'sheet', 'sheet:Precios 2026', 'lupita', "Hoja 'Precios 2026', fila 'Reja ventana 1.2m': se corrigió un error de dedo en la descripción"],
  ['2026-11-18T15:00', 'whatsapp', 'wa:ventas', 'marisol', 'Le dije al cliente que lo pensamos y le contestamos el lunes'],
];

// Routine traffic. Mentions of a topic after a decision are the observable "reuse" signal.
const ROUTINE_TOPIC = {
  lamina_c14: ['Me pasas 15 láminas cal 14 para el pedido de mañana', 'Llegaron las láminas calibre 14, ya están en el rack', 'Kevin, need 30 sheets of 14-gauge for Monday'],
  gas_soldadura: ['Se está acabando el tanque de mezcla 75/25', 'Pidan otro cilindro de 75/25 para el sábado'],
  pintura: ['Ya regresaron los portones de pintura', 'Hay que mandar 8 piezas a pintura el jueves'],
  porton: ['El portón de la colonia Mitras ya quedó', 'Cliente pregunta por un portón corredizo de 5m'],
  anticipo: ['Ya cayó el anticipo del pedido de rejas', 'Cliente pregunta si puede dar el anticipo en dos partes'],
  flete: ['El flete pasa a las 3', 'Las entregas de Apodaca ya salieron'],
  cli_ridgeline: ['Ridgeline sent the new drawings', 'Ya salió lo de Ridgeline'],
  ptr: ['Se están acabando los tramos de PTR 2x2', 'Ya cortamos el PTR para las rejas'],
  rejas: ['Las rejas de la escuela ya están en soldadura', 'Faltan 4 rejas para el lunes'],
  microalambre: ['Llegó el microalambre', 'MIG wire spools arrived, 6 boxes'],
  cotizacion: ['Ya mandé la cotización a Herrería López', 'Me piden cotización de 20 rejas'],
  plasma: ['El plasma necesita boquillas nuevas', 'Corté las placas en el plasma'],
  facturacion: ['Ya timbré la factura del portón', 'Ana, te paso las facturas de la semana'],
  qc: ['Pasó la prueba de espesor de pintura el lote de hoy', 'Tere, ¿ya llenaste control de calidad?'],
  epp: ['Faltan caretas en el área de corte', 'Ya llegaron guantes y EPP nuevo'],
  credito: ['Vázquez mandó pago de contado', 'Lupita, ¿Vázquez ya pagó de contado lo de esta semana?'],
  embarque: ['Embarque consolidado de Ridgeline listo para el viernes', 'Border paperwork done for the consolidated load'],
  tornilleria: ['Llegaron las cajas de tornillería', 'Se acabaron los tornillos de 3/8'],
  dobladora: ['La dobladora ya quedó del mantenimiento', 'La dobladora hace ruido otra vez'],
  sabado: ['¿Este sábado sí venimos?'],
  cli_lopez: ['Herrería López pidió otras 10 rejas', 'Ya salió el pedido de Herrería López'],
  junta: ['¿A qué hora es la junta?'],
  riel: ['Ya llegó el riel para los portones grandes'],
};
// how many routine mentions each topic gets after its (latest) decision: noisy version of refsTrue
const GENERIC = ['Buenos días', 'Ok gracias', 'Va', 'Voy para allá', '¿Alguien vio el flexómetro grande?', 'Ya llegó la comida',
  'Me avisan cuando terminen el corte', 'Thanks Kevin, received', 'Pásame la foto del plano', '¿Quién tiene la llave de la bodega?',
  'Listo', 'Sale, gracias', 'Noted, thanks', 'Ahí te encargo', 'Ya quedó'];

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const addMin = (iso, m) => { const d = new Date(iso + ':00Z'); d.setUTCMinutes(d.getUTCMinutes() + m); return d.toISOString().slice(0, 16); };
const lang = t => (/\b(the|we|why|because|is|are|for|from|do|did|our)\b/i.test(t) ? 'en' : 'es');

export function buildCorpus(seed = 7) {
  const r = rng(seed);
  const raw = [];
  const gold = [];
  for (const s of S) {
    const g = { id: s.id, topic: s.topic, who: s.who, supersedes: s.supersedes || null, alt: s.alt, cons: s.cons,
      impact: s.impact, knowersTrue: s.knowersTrue, docTrue: s.docTrue, refsTrue: s.refsTrue, ts: s.start, q: s.q, src: s.src, keys: [] };
    s.msgs.forEach(([off, author, text, role], i) => {
      const key = `${s.id}.${i}`;
      raw.push({ key, ts: addMin(s.start, off), source: s.src, channel: s.ch, author, to: s.to || null, cell: s.cell || null, text, role, did: s.id });
      if (role === 'decision' || role === 'both') g.decisionKey = key;
      if (role === 'why' || role === 'both') g.whyKey = key;
    });
    if (!g.whyKey) g.whyKey = null;
    gold.push(g);
  }
  HARD_NEG.forEach(([ts, src, ch, author, text, to], i) =>
    raw.push({ key: `N${i}`, ts, source: src, channel: ch, author, to: to || null, cell: null, text, role: 'neg' }));

  // routine mentions: placed after the latest decision on that topic, count ~ refsTrue +/- noise
  const latest = {};
  for (const g of gold) if (!latest[g.topic] || g.ts > latest[g.topic].ts) latest[g.topic] = g;
  let k = 0;
  const chans = Object.keys(CHANNELS);
  for (const [topic, g] of Object.entries(latest)) {
    const pool = ROUTINE_TOPIC[topic] || [];
    if (!pool.length) continue;
    const n = Math.max(0, Math.round(g.refsTrue * (0.6 + 0.8 * r())));
    const t0 = new Date(g.ts + ':00Z').getTime(), t1 = new Date(NOW + ':00Z').getTime();
    for (let i = 0; i < n; i++) {
      const ch = chans[Math.floor(r() * chans.length)];
      const members = CHANNELS[ch];
      const t = new Date(t0 + (0.05 + 0.95 * r()) * (t1 - t0)).toISOString().slice(0, 16);
      raw.push({ key: `R${k++}`, ts: t, source: 'whatsapp', channel: ch, author: members[Math.floor(r() * members.length)], to: null, cell: null, text: pool[Math.floor(r() * pool.length)], role: 'ctx' });
    }
  }
  const T0 = new Date('2025-06-01T00:00:00Z').getTime(), T1 = new Date(NOW + ':00Z').getTime();
  for (let i = 0; i < 140; i++) {
    const ch = chans[Math.floor(r() * chans.length)];
    const members = CHANNELS[ch];
    const t = new Date(T0 + r() * (T1 - T0)).toISOString().slice(0, 16);
    raw.push({ key: `G${i}`, ts: t, source: 'whatsapp', channel: ch, author: members[Math.floor(r() * members.length)], to: null, cell: null, text: GENERIC[Math.floor(r() * GENERIC.length)], role: 'ctx' });
  }

  raw.sort((a, b) => (a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : a.key < b.key ? -1 : 1));
  const idOf = {};
  const messages = raw.map((m, i) => { const id = 'M' + String(i + 1).padStart(4, '0'); idOf[m.key] = id; return { id, ...m, lang: lang(m.text) }; });
  for (const g of gold) { g.decisionMsg = idOf[g.decisionKey]; g.whyMsg = g.whyKey ? idOf[g.whyKey] : null; }
  const questions = gold.map(g => ({ id: 'Q' + g.id.slice(1), lang: g.q[0], text: g.q[1], gold: g.id, goldSource: g.whyMsg || g.decisionMsg, expectNoWhy: !g.whyMsg }));
  // strip labels from what the pipeline sees
  const visible = messages.map(({ role, did, key, ...m }) => m);
  return { people: PEOPLE, channels: CHANNELS, messages: visible, labelled: messages, gold, questions, now: NOW };
}
