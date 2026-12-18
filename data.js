// ============================================================
// Matplan – råvarer og oppskrifter
// Næringsverdier er OMTRENTLIGE tall per 100 g (k = kcal, p = protein,
// c = karbohydrater, f = fett). Mengder i oppskriftene er gram per voksen.
// basis: true  = regnes som noe dere har hjemme (kan endres i appen).
// unit/per     = vises som stykk/fedd/dl i handlelisten (per = gram per enhet).
// pk           = pakkestørrelse i gram (fra Oda). Oppskriftene bruker alltid
//                hele pakker til 2 voksne, så det ikke blir noe til overs.
// ============================================================

const ING = {
  // Kjøtt og fisk
  kylling:     { n: 'Kyllingfilet', kat: 'Kjøtt og fisk', k: 105, p: 23, c: 0, f: 1.5, pk: 400 },
  deig:        { n: 'Karbonadedeig (ca. 5 % fett)', kat: 'Kjøtt og fisk', k: 125, p: 21, c: 0, f: 5, pk: 400 },
  bacon:       { n: 'Bacon i terninger', kat: 'Kjøtt og fisk', k: 300, p: 14, c: 1, f: 27, pk: 180 },
  torsk:       { n: 'Torskefilet', kat: 'Kjøtt og fisk', k: 80, p: 18, c: 0, f: 0.7, pk: 400 },
  fiskeboller: { n: 'Fiskeboller', kat: 'Kjøtt og fisk', k: 70, p: 6.5, c: 5, f: 2.8, pk: 800, pkNavn: 'boks' },
  reker:       { n: 'Reker, pillede', kat: 'Kjøtt og fisk', k: 70, p: 16, c: 0, f: 0.8, pk: 200 },

  // Meieri og egg
  feta:        { n: 'Fetaost', kat: 'Meieri og egg', k: 265, p: 14, c: 1, f: 22, pk: 200 },
  mozzarella:  { n: 'Mozzarella', kat: 'Meieri og egg', k: 240, p: 18, c: 1, f: 18, pk: 125 },
  revetost:    { n: 'Revet ost', kat: 'Meieri og egg', k: 340, p: 27, c: 0, f: 26 },
  parmesan:    { n: 'Parmesan', kat: 'Meieri og egg', k: 400, p: 33, c: 0, f: 29 },
  romme:       { n: 'Lettrømme (17 %)', kat: 'Meieri og egg', k: 175, p: 2.8, c: 3.6, f: 17 },
  creme:       { n: 'Lett crème fraîche (17 %)', kat: 'Meieri og egg', k: 185, p: 2.6, c: 3.5, f: 17 },
  melk:        { n: 'Lettmelk', kat: 'Meieri og egg', k: 40, p: 3.5, c: 4.5, f: 0.5, unit: 'dl', per: 100 },
  egg:         { n: 'Egg', kat: 'Meieri og egg', k: 143, p: 12.5, c: 0.7, f: 10, unit: 'stk', per: 60 },

  // Frukt og grønt
  cherry:      { n: 'Cherrytomater', kat: 'Frukt og grønt', k: 20, p: 0.9, c: 3, f: 0.2 },
  hvitlok:     { n: 'Hvitløk', kat: 'Frukt og grønt', k: 140, p: 6, c: 28, f: 0.5, unit: 'fedd', per: 5 },
  lok:         { n: 'Løk', kat: 'Frukt og grønt', k: 40, p: 1.1, c: 8, f: 0.1, unit: 'stk', per: 100 },
  paprika:     { n: 'Paprika', kat: 'Frukt og grønt', k: 30, p: 1, c: 5, f: 0.3, unit: 'stk', per: 150 },
  brokkoli:    { n: 'Brokkoli', kat: 'Frukt og grønt', k: 34, p: 2.8, c: 4, f: 0.4 },
  spinat:      { n: 'Babyspinat', kat: 'Frukt og grønt', k: 23, p: 2.9, c: 1.4, f: 0.4 },
  salat:       { n: 'Salat, tomat og agurk', kat: 'Frukt og grønt', k: 17, p: 0.9, c: 2.8, f: 0.2 },
  avokado:     { n: 'Avokado', kat: 'Frukt og grønt', k: 160, p: 2, c: 2, f: 15, unit: 'stk', per: 140 },
  poteter:     { n: 'Poteter', kat: 'Frukt og grønt', k: 76, p: 2, c: 16, f: 0.1 },
  gulrot:      { n: 'Gulrøtter', kat: 'Frukt og grønt', k: 35, p: 0.8, c: 7, f: 0.2 },

  // Frysevarer
  wok:         { n: 'Wokgrønnsaker (frosne)', kat: 'Frysevarer', k: 30, p: 1.5, c: 5, f: 0.3 },
  erter:       { n: 'Erter (frosne)', kat: 'Frysevarer', k: 80, p: 5.4, c: 10, f: 0.4 },

  // Hermetikk og glass
  knust:       { n: 'Knuste tomater (boks)', kat: 'Hermetikk og glass', k: 22, p: 1.2, c: 3.5, f: 0.2 },
  kidney:      { n: 'Kidneybønner (avrent)', kat: 'Hermetikk og glass', k: 100, p: 7, c: 14, f: 0.5 },
  mais:        { n: 'Mais (boks)', kat: 'Hermetikk og glass', k: 80, p: 2.5, c: 14, f: 1.3 },
  ananas:      { n: 'Ananasbiter (boks)', kat: 'Hermetikk og glass', k: 50, p: 0.5, c: 12, f: 0.1 },
  tacosaus:    { n: 'Tacosaus / salsa', kat: 'Hermetikk og glass', k: 40, p: 1.5, c: 8, f: 0.2 },

  // Brød
  tortilla:    { n: 'Tortillalefser (medium)', kat: 'Brød og tortilla', k: 310, p: 8.5, c: 50, f: 8, unit: 'stk', per: 40 },

  // Basisvarer (regnes som hjemme)
  pasta:       { n: 'Pasta / spagetti', kat: 'Tørrvarer', k: 355, p: 12.5, c: 71, f: 1.5, basis: true },
  ris:         { n: 'Ris', kat: 'Tørrvarer', k: 350, p: 7, c: 78, f: 0.6, basis: true },
  mel:         { n: 'Hvetemel / maisenna', kat: 'Tørrvarer', k: 340, p: 10, c: 70, f: 1.5, basis: true },
  olje:        { n: 'Olje / olivenolje', kat: 'Tørrvarer', k: 900, p: 0, c: 0, f: 100, basis: true },
  sesamolje:   { n: 'Sesamolje', kat: 'Tørrvarer', k: 900, p: 0, c: 0, f: 100, basis: true },
  smor:        { n: 'Smør', kat: 'Meieri og egg', k: 740, p: 0.5, c: 0.5, f: 82, basis: true },
  tacokrydder: { n: 'Tacokrydder', kat: 'Krydder og sauser', k: 300, p: 8, c: 50, f: 6, basis: true },
  karri:       { n: 'Karri', kat: 'Krydder og sauser', k: 300, p: 12, c: 50, f: 14, basis: true },
  soya:        { n: 'Soyasaus', kat: 'Krydder og sauser', k: 60, p: 8, c: 5, f: 0, basis: true },
  gochujang:   { n: 'Gochujang', kat: 'Krydder og sauser', k: 220, p: 4, c: 45, f: 2, basis: true },
  ketchup:     { n: 'Ketchup', kat: 'Krydder og sauser', k: 100, p: 1.5, c: 23, f: 0.2, basis: true },
  sweetchili:  { n: 'Sweet chili-saus', kat: 'Krydder og sauser', k: 200, p: 0.3, c: 48, f: 0.3, basis: true },
};

// ------------------------------------------------------------
// Oda-lenker i handlelisten.
// Tall  = produktnummer hos Oda (lenken går rett til varen).
// Tekst = søk hos Oda (brukes til vi har valgt en bestemt vare).
// Vanlige råvarer: billigste aktuelle vare hos Oda, sjekket 18.12.2026.
// Kjøtt, fisk og ost: valgt for kvalitet, godkjent av brukeren 18.12.2026.
// ------------------------------------------------------------
const ODA = {
  // Kjøtt, fisk og ost
  kylling: 66899,     // Ytterøy kyllingfilet, saktevoksende, 400 g
  deig: 70184,        // Gilde karbonadedeig 100 % storfe 5 %, 400 g
  torsk: 30050,       // Domstein torskefilet uten skinn, fersk, ca. 400 g
  fiskeboller: 20890, // Vesteraalens fiskeboller 800 g
  reker: 70043,       // Lerøy Raske reker, spiseklare, 200 g
  bacon: 517,         // Gilde Smårettbacon 180 g
  feta: 4480,         // Apetina Classic 200 g
  mozzarella: 4384,   // Valgrande fersk mozzarella 125 g
  // Meieri og egg
  revetost: 30076,   // Prima Lavpris revet ost 500 g
  parmesan: 69651,   // Delivida Grana Padano 125 g
  romme: 3697,       // Q Lettrømme 17 % 300 g
  creme: 64626,      // Q Lett crème fraîche 17 % 300 g
  melk: 446,         // Tine Lettmelk 0,5 % 1 l
  egg: 69366,        // Prior egg 6 stk
  // Frukt og grønt
  cherry: 63848,     // Cherrytomater Vår Laveste Pris 250 g
  hvitlok: 'hvitløk',
  lok: 19627,        // Gul løk Vår Laveste Pris 1 kg
  paprika: 27626,    // Stor paprika rød 2 stk
  brokkoli: 27256,   // Brokkoli Vår Laveste Pris
  spinat: 26252,     // Babyspinat 100 g
  salat: 39172,      // Isbergsalat Vår Laveste Pris
  avokado: 9452,     // Avokado modnet 2 stk
  poteter: 27048,    // Mandelpoteter Vår Laveste Pris 2 kg
  gulrot: 9212,      // Gulrøtter 1 kg
  // Frysevarer
  wok: 62054,        // REMA Norsk wokblanding 500 g
  erter: 67495,      // Erter 500 g
  // Hermetikk og glass
  knust: 8474,       // REMA Grovhakkede tomater 400 g
  kidney: 66137,     // REMA Kidneybønner 400 g
  mais: 65878,       // Prima Lavpris maiskorn 340 g
  ananas: 16311,     // Prima Lavpris ananas i biter 567 g
  tacosaus: 53289,   // REMA Tacosaus medium 230 g
  // Brød
  tortilla: 68781,   // Prima Lavpris tortillas 12 stk
};

function odaUrl(key) {
  const v = ODA[key];
  if (typeof v === 'number') return `https://oda.com/no/products/${v}/`;
  return 'https://oda.com/no/search/products/?q=' + encodeURIComponent(v || ING[key].n.split('/')[0].split('(')[0].trim());
}

const OPPSKRIFTER = [
  {
    id: 'feta', navn: 'Fetaostpasta med kylling', tid: 35,
    ing: [['pasta', 50], ['feta', 100], ['cherry', 150], ['kylling', 200], ['hvitlok', 5], ['olje', 3], ['spinat', 30]],
    steg: [
      'Sett ovnen på 200 °C.',
      'Legg cherrytomater, hvitløk og olje i en ildfast form. Legg fetaosten hel i midten, strø over pepper og oregano. Stek i ca. 30 min.',
      'Skjær kyllingen i biter og stek den gjennom i en panne. Smak til med salt og pepper.',
      'Kok pastaen etter anvisningen på pakken.',
      'Mos feta og tomater til en saus i formen. Vend inn spinat, kylling og pasta.',
    ],
  },
  {
    id: 'bolognese', navn: 'Spagetti og kjøttdeig', tid: 30,
    ing: [['pasta', 80], ['deig', 200], ['knust', 200], ['lok', 60], ['hvitlok', 5], ['revetost', 15], ['olje', 5]],
    steg: [
      'Hakk løk og hvitløk og fres dem myke i olje.',
      'Tilsett kjøttdeigen og stek til den er brun. Krydre med salt, pepper og gjerne oregano.',
      'Hell i knuste tomater og la sausen småkoke i 10–15 min.',
      'Kok spagettien imens.',
      'Server med revet ost på toppen.',
    ],
  },
  {
    id: 'mozzapasta', navn: 'Kylling og mozzarella med pasta', tid: 35,
    ing: [['pasta', 75], ['kylling', 200], ['mozzarella', 62.5], ['knust', 150], ['spinat', 50], ['olje', 3], ['hvitlok', 5]],
    steg: [
      'Sett ovnen på 220 °C og kok pastaen.',
      'Stek kyllingen i biter i olje med hvitløk, salt og pepper.',
      'Bland pasta, kylling, knuste tomater og spinat i en ildfast form.',
      'Riv eller skjær mozzarellaen over og gratiner i ca. 10 min til osten er gyllen.',
    ],
  },
  {
    id: 'gochujang', navn: 'Gochujang-pasta med kjøttdeig', tid: 25,
    ing: [['pasta', 80], ['deig', 200], ['gochujang', 25], ['creme', 40], ['lok', 50], ['hvitlok', 5], ['soya', 10]],
    steg: [
      'Kok pastaen. Ta vare på en kopp pastavann.',
      'Fres hakket løk og hvitløk, og stek kjøttdeigen brun.',
      'Rør inn gochujang, soyasaus og crème fraîche. Spe med litt pastavann til sausen blir blank.',
      'Vend inn pastaen og server.',
    ],
  },
  {
    id: 'sotsur', navn: 'Søt-sur kylling med ris', tid: 30,
    ing: [['ris', 75], ['kylling', 200], ['ananas', 80], ['paprika', 100], ['lok', 50], ['ketchup', 30], ['soya', 10], ['mel', 8], ['olje', 10]],
    steg: [
      'Kok risen.',
      'Rør sammen saus: ketchup, soyasaus, litt ananassaft fra boksen, en skvett eddik og maisenna utrørt i litt vann.',
      'Stek kyllingbiter i olje til de er gjennomstekte. Tilsett paprika og løk i biter og stek et par minutter til.',
      'Hell i sausen og ananasbitene og la det koke opp til sausen tykner. Server med ris.',
    ],
  },
  {
    id: 'taco', navn: 'Taco', tid: 25,
    ing: [['deig', 200], ['tacokrydder', 8], ['tortilla', 80], ['revetost', 20], ['tacosaus', 50], ['salat', 150], ['mais', 50], ['romme', 30]],
    steg: [
      'Stek kjøttdeigen brun og rør inn tacokrydder og litt vann. La det koke inn.',
      'Kutt salat, tomat og agurk.',
      'Varm tortillalefsene.',
      'Sett alt på bordet og la alle bygge sin egen.',
    ],
  },
  {
    id: 'enchiladas', navn: 'Kyllingenchiladas', tid: 40,
    ing: [['tortilla', 80], ['kylling', 200], ['kidney', 60], ['paprika', 50], ['tacosaus', 80], ['revetost', 25], ['romme', 30], ['tacokrydder', 6]],
    steg: [
      'Sett ovnen på 200 °C.',
      'Stek kyllingbiter med tacokrydder. Bland inn kidneybønner, paprika og halvparten av tacosausen.',
      'Fyll tortillalefsene, rull dem sammen og legg dem tett i en ildfast form.',
      'Hell resten av tacosausen over og strø på revet ost. Stek i ca. 15 min. Server med rømme.',
    ],
  },
  {
    id: 'fiskeboller', navn: 'Fiskeboller i karrisaus med reker og ris', tid: 25,
    ing: [['fiskeboller', 400], ['reker', 100], ['ris', 60], ['melk', 100], ['mel', 10], ['smor', 10], ['karri', 3], ['gulrot', 50]],
    steg: [
      'Kok risen.',
      'Smelt smør, rør inn mel og karri. Spe med melk og litt kraft fra fiskebolleboksen under omrøring.',
      'Tilsett gulrot i tynne skiver og la sausen småkoke i 5 min.',
      'Legg i fiskeboller og reker og varm dem gjennom. Server med ris.',
    ],
  },
  {
    id: 'koreansk', navn: 'Koreansk kjøttdeig med ris og egg', tid: 25,
    ing: [['ris', 70], ['deig', 200], ['brokkoli', 150], ['egg', 60], ['soya', 15], ['sesamolje', 5], ['hvitlok', 5], ['gochujang', 10]],
    steg: [
      'Kok risen.',
      'Stek kjøttdeigen med hvitløk. Rør inn soyasaus, gochujang og sesamolje.',
      'Damp eller kok brokkolien i 3–4 min.',
      'Stek et speilegg per person.',
      'Legg ris, kjøttdeig og brokkoli i skåler med egget på toppen.',
    ],
  },
  {
    id: 'wok', navn: 'Kyllingwok med ris', tid: 20,
    ing: [['ris', 75], ['kylling', 200], ['wok', 250], ['soya', 15], ['sweetchili', 25], ['olje', 10]],
    steg: [
      'Kok risen.',
      'Stek kyllingbiter på høy varme i olje.',
      'Tilsett wokgrønnsakene og stek til de er varme, men fortsatt sprø.',
      'Rør inn soyasaus og sweet chili. Server med ris.',
    ],
  },
  {
    id: 'carbonara', navn: 'Carbonara med kylling og erter', tid: 25,
    ing: [['pasta', 80], ['kylling', 200], ['egg', 60], ['parmesan', 15], ['erter', 60]],
    steg: [
      'Kok pastaen. Legg erterne i kjelen det siste minuttet.',
      'Stek kyllingbiter gjennom i en panne med salt og pepper.',
      'Visp sammen egg og revet parmesan.',
      'Ta pannen av varmen. Vend inn pasta og erter, og deretter eggeblandingen. Rør raskt så det blir en kremet saus (ikke eggerøre). Spe med litt pastavann.',
    ],
  },
  {
    id: 'burritobowl', navn: 'Taco-risbolle med kylling', tid: 25,
    ing: [['ris', 60], ['kylling', 200], ['tacokrydder', 6], ['kidney', 60], ['mais', 50], ['tacosaus', 50], ['revetost', 20], ['romme', 30], ['avokado', 35]],
    steg: [
      'Kok risen.',
      'Stek kyllingbiter med tacokrydder.',
      'Varm kidneybønner og mais.',
      'Bygg skåler: ris i bunnen, så kylling, bønner, mais, salsa, ost, rømme og avokado.',
    ],
  },
  {
    id: 'chili', navn: 'Chili con carne med ris', tid: 35,
    ing: [['ris', 65], ['deig', 200], ['kidney', 80], ['knust', 200], ['lok', 60], ['paprika', 60], ['romme', 30], ['tacokrydder', 6]],
    steg: [
      'Kok risen.',
      'Fres løk og paprika, og stek kjøttdeigen brun. Krydre med tacokrydder (eller chili, spisskummen og paprika).',
      'Tilsett knuste tomater og kidneybønner. La det småkoke i 15–20 min.',
      'Server med ris og en klatt rømme.',
    ],
  },
  {
    id: 'torsk', navn: 'Torsk med bacon, poteter og gulrøtter', tid: 30,
    ing: [['torsk', 200], ['poteter', 250], ['smor', 5], ['bacon', 90], ['gulrot', 100]],
    steg: [
      'Kok potetene.',
      'Kok gulrøttene de siste 10 minuttene.',
      'Stek bacon sprøtt. Ta det ut av pannen.',
      'Stek torsken i smør i 3–4 min på hver side, eller til den flaker seg. Salt og pepper.',
      'Server med baconet og stekefettet over.',
    ],
  },
];
