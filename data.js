/* GOODBAR SPORT — base content.
   Menu names and prices are copied from the restaurant's supplied menu.
   Prices are in euros; null = no price published (the admin can set one).
   Anything here can be overridden from the admin panel (#admin), which saves to the site database. */
window.GB_DATA = {
  venue: {
    name: "GOODBAR SPORT",
    street: "Alfonso VIII Kalea, 8",
    city: "20005 Donostia-San Sebastián",
    region: "Gipuzkoa, España",
    phone: "+34 943 28 13 63",
    maps: "https://maps.app.goo.gl/v5ZfTwF6zpT4E7SQ7",
    directions: "https://www.google.com/maps/dir/?api=1&destination=Goodbar+Sport%2C+Alfonso+VIII+Kalea+8%2C+20005+Donostia-San+Sebasti%C3%A1n"
  },

  categories: [
    { id: "desayunos",   img: "img/toast-sm.webp",          icon: "sun" },
    { id: "raciones",    img: "img/plate-sm.webp",          icon: "share" },
    { id: "ensaladas",   img: null,                         icon: "leaf" },
    { id: "hamburguesas",img: null,                         icon: "burger" },
    { id: "bocatas",     img: null,                         icon: "bread" },
    { id: "combinados",  img: null,                         icon: "plate" },
    { id: "postres",     img: null,                         icon: "ice" },
    { id: "cafe",        img: null,                         icon: "cup" },
    { id: "refrescos",   img: null,                         icon: "glass" },
    { id: "extras",      img: null,                         icon: "plus" }
  ],

  /* d: description per language. If the Spanish name already describes the dish, es is left empty. */
  items: [
    // DESAYUNOS
    { id:"d1", cat:"desayunos", name:"Baguette tostada con tomate y aceite", price:4.5, veg:true,
      d:{es:"", en:"Toasted baguette with tomato and olive oil.", eu:"Baguette txigortua, tomatea eta olioa.", fr:"Baguette grillée, tomate et huile d'olive."}},
    { id:"d2", cat:"desayunos", name:"Baguette tostada con jamón y tomate", price:7.5,
      d:{es:"", en:"Toasted baguette with ham and tomato.", eu:"Baguette txigortua, urdaiazpikoa eta tomatea.", fr:"Baguette grillée, jambon et tomate."}},
    { id:"d3", cat:"desayunos", name:"Tostada semilla de mantequilla y mermelada", price:4, veg:true,
      d:{es:"", en:"Seeded toast with butter and jam.", eu:"Hazi-ogi txigortua, gurina eta marmelada.", fr:"Tartine aux graines, beurre et confiture."}},
    { id:"d4", cat:"desayunos", name:"Tostada con huevo estrellado y bacon crujiente", price:7.5,
      d:{es:"", en:"Toast with fried egg and crispy bacon.", eu:"Ogi txigortua, arrautza frijitua eta hirugiharra kurruskaria.", fr:"Tartine, œuf au plat et bacon croustillant."}},
    { id:"d5", cat:"desayunos", name:"Tostada con guacamole, cherry, rúcula y huevo", price:7, veg:true,
      d:{es:"", en:"Toast with guacamole, cherry tomatoes, rocket and egg.", eu:"Ogi txigortua, guakamolea, cherry tomateak, rukula eta arrautza.", fr:"Tartine, guacamole, tomates cerises, roquette et œuf."}},

    // RACIONES
    { id:"r1", cat:"raciones", name:"Nachos 3 salsas", price:11.5,
      d:{es:"Con bacon, guacamole, tomate en dados y jalapeños.", en:"With bacon, guacamole, diced tomato and jalapeños.", eu:"Hirugiharra, guakamolea, tomate zatituak eta jalapeñoak.", fr:"Avec bacon, guacamole, dés de tomate et jalapeños."}},
    { id:"r2", cat:"raciones", name:"Patatas bravas Ali Oli", price:9.5,
      d:{es:"Patatas bravas con el alioli de la casa.", en:"Patatas bravas with the house alioli.", eu:"Patata bravak etxeko aliolioarekin.", fr:"Patatas bravas à l'aïoli maison."}},
    { id:"r3", cat:"raciones", name:"Patatas Goodbar", price:11,
      d:{es:"Patatas fritas con carne desmenuzada y salsa picante.", en:"French fries with shredded meat and hot sauce.", eu:"Patata frijituak, haragi xehatua eta saltsa mina.", fr:"Frites, viande effilochée et sauce piquante."}},
    { id:"r4", cat:"raciones", name:"Rabas rebozadas", price:11,
      d:{es:"Tiras de calamar rebozadas con salsa agria.", en:"Breaded squid strips with sour sauce.", eu:"Kalamar-zerrenda arrautzatuak, saltsa garratzarekin.", fr:"Lanières de calamar panées, sauce aigre."}},
    { id:"r5", cat:"raciones", name:"Alitas de pollo rebozadas", price:10.5,
      d:{es:"Alitas de pollo crujientes con salsa barbacoa.", en:"Crispy chicken wings with barbecue sauce.", eu:"Oilasko-hego kurruskariak, barbakoa saltsarekin.", fr:"Ailes de poulet croustillantes, sauce barbecue."}},
    { id:"r6", cat:"raciones", name:"Huevos rotos con jamón", price:10.5,
      d:{es:"Huevos rotos con jamón ibérico.", en:"Broken eggs with Iberian ham.", eu:"Arrautza apurtuak urdaiazpiko iberikoarekin.", fr:"Œufs cassés au jambon ibérique."}},
    { id:"r7", cat:"raciones", name:"Carrilleras en salsa española", price:16.5,
      d:{es:"Carrilleras de cerdo en salsa española con puré de patata.", en:"Pork cheeks in Spanish sauce with mashed potatoes.", eu:"Txerri-masailak saltsa espainiarrean, patata-purearekin.", fr:"Joues de porc en sauce espagnole, purée de pommes de terre."}},
    { id:"r8", cat:"raciones", name:"Txipirones plancha", price:11,
      d:{es:"Txipirones a la plancha con cebolla caramelizada.", en:"Grilled baby squid with caramelised onion.", eu:"Txipiroiak plantxan, tipula karamelizatuarekin.", fr:"Petits calamars à la plancha, oignon caramélisé."}},
    { id:"r9", cat:"raciones", name:"Croquetas", price:10,
      d:{es:"Croquetas caseras.", en:"Homemade croquettes.", eu:"Etxeko kroketak.", fr:"Croquettes maison."}},

    // ENSALADAS
    { id:"e1", cat:"ensaladas", name:"De Tomate", price:15,
      d:{es:"Tomate en rodajas, cebolla, atún y aceitunas.", en:"Sliced tomato, onion, tuna and olives.", eu:"Tomate xerrak, tipula, atuna eta olibak.", fr:"Tomate en tranches, oignon, thon et olives."}},
    { id:"e2", cat:"ensaladas", name:"César", price:15.5,
      d:{es:"Mezcla de hojas, pollo crujiente, picatostes, queso y salsa César.", en:"Mixed leaves, crispy chicken, croutons, cheese and Caesar sauce.", eu:"Hosto nahasiak, oilasko kurruskaria, ogi frijitua, gazta eta César saltsa.", fr:"Mesclun, poulet croustillant, croûtons, fromage et sauce César."}},
    { id:"e3", cat:"ensaladas", name:"Mixta", price:16,
      d:{es:"Lechuga, tomate, atún, huevo, aceitunas y espárragos.", en:"Lettuce, tomato, tuna, egg, olives and asparagus.", eu:"Letxuga, tomatea, atuna, arrautza, olibak eta zainzuriak.", fr:"Laitue, tomate, thon, œuf, olives et asperges."}},
    { id:"e4", cat:"ensaladas", name:"Carpaccio de remolacha", price:14, veg:true,
      d:{es:"Remolacha, rúcula, nueces, queso de cabra y aliño.", en:"Beetroot, rocket, walnuts, goat cheese and dressing.", eu:"Erremolatxa, rukula, intxaurrak, ahuntz-gazta eta ongailua.", fr:"Betterave, roquette, noix, fromage de chèvre et vinaigrette."}},

    // HAMBURGUESAS
    { id:"h1", cat:"hamburguesas", name:"Goodbar Clásico", price:15, star:true,
      d:{es:"Ternera, mozzarella, jamón York, lechuga, tomate, huevo frito y salsa chimichurri.", en:"Beef, mozzarella, York ham, lettuce, tomato, fried egg and chimichurri sauce.", eu:"Txahala, mozzarella, York urdaiazpikoa, letxuga, tomatea, arrautza frijitua eta chimichurri saltsa.", fr:"Bœuf, mozzarella, jambon blanc, laitue, tomate, œuf au plat et sauce chimichurri."}},
    { id:"h2", cat:"hamburguesas", name:"Veggie Burger", price:14, veg:true,
      d:{es:"Hamburguesa vegetal, champiñones, mozzarella, lechuga, tomate, huevo y salsa tártara.", en:"Vegetarian patty, mushrooms, mozzarella, lettuce, tomato, egg and tartare sauce.", eu:"Barazki-hanburgesa, txanpinoiak, mozzarella, letxuga, tomatea, arrautza eta tartara saltsa.", fr:"Galette végétarienne, champignons, mozzarella, laitue, tomate, œuf et sauce tartare."}},
    { id:"h3", cat:"hamburguesas", name:"Ranch Burger", price:16,
      d:{es:"Ternera, mozzarella, panceta, pepinillos, cebolla caramelizada y salsa ranch.", en:"Beef, mozzarella, pork belly, pickles, caramelised onion and ranch sauce.", eu:"Txahala, mozzarella, txerri-sabelkia, pepinilloak, tipula karamelizatua eta ranch saltsa.", fr:"Bœuf, mozzarella, poitrine de porc, cornichons, oignon caramélisé et sauce ranch."}},
    { id:"h4", cat:"hamburguesas", name:"Cheese Burger", price:16,
      d:{es:"Doble de ternera, cheddar, mozzarella, gouda, bacon, mayonesa y mostaza.", en:"Double beef, cheddar, mozzarella, Gouda, bacon, mayonnaise and mustard.", eu:"Txahal bikoitza, cheddarra, mozzarella, Gouda, hirugiharra, maionesa eta ziapea.", fr:"Double bœuf, cheddar, mozzarella, gouda, bacon, mayonnaise et moutarde."}},
    { id:"h5", cat:"hamburguesas", name:"Chicken Burger", price:14.5,
      d:{es:"Pechuga de pollo crujiente, champiñones, cebolla salteada, lechuga, gouda, bacon y salsa barbacoa.", en:"Crispy chicken breast, mushrooms, sautéed onion, lettuce, Gouda, bacon and barbecue sauce.", eu:"Oilasko-bular kurruskaria, txanpinoiak, tipula salteatua, letxuga, Gouda, hirugiharra eta barbakoa saltsa.", fr:"Blanc de poulet croustillant, champignons, oignon sauté, laitue, gouda, bacon et sauce barbecue."}},
    { id:"h6", cat:"hamburguesas", name:"Texas Burger", price:15,
      d:{es:"Ternera, mozzarella, guacamole, jalapeños, cebolla, tomate y salsa picante.", en:"Beef, mozzarella, guacamole, jalapeños, onion, tomato and hot sauce.", eu:"Txahala, mozzarella, guakamolea, jalapeñoak, tipula, tomatea eta saltsa mina.", fr:"Bœuf, mozzarella, guacamole, jalapeños, oignon, tomate et sauce piquante."}},

    // BOCATAS
    { id:"b1", cat:"bocatas", name:"Erreala", price:17, fries:true,
      d:{es:"Ternera, lechuga, tomate, mozzarella, jamón ahumado, huevo frito y mayonesa.", en:"Beef, lettuce, tomato, mozzarella, smoked ham, fried egg and mayonnaise.", eu:"Txahala, letxuga, tomatea, mozzarella, urdaiazpiko ketua, arrautza frijitua eta maionesa.", fr:"Bœuf, laitue, tomate, mozzarella, jambon fumé, œuf au plat et mayonnaise."}},
    { id:"b2", cat:"bocatas", name:"Champions League", price:16.5, fries:true,
      d:{es:"Ternera rebozada, mozzarella, jamón ahumado, lechuga y pesto de albahaca.", en:"Breaded beef, mozzarella, smoked ham, lettuce and basil pesto.", eu:"Txahal arrautzatua, mozzarella, urdaiazpiko ketua, letxuga eta albahaka-pestoa.", fr:"Bœuf pané, mozzarella, jambon fumé, laitue et pesto au basilic."}},
    { id:"b3", cat:"bocatas", name:"La Liga", price:11,
      d:{es:"Bacon, lomo, queso y pimiento verde.", en:"Bacon, pork loin, cheese and green pepper.", eu:"Hirugiharra, txerri-solomoa, gazta eta piper berdea.", fr:"Bacon, filet de porc, fromage et poivron vert."}},
    { id:"b4", cat:"bocatas", name:"La Vuelta", price:12, fries:true,
      d:{es:"Jamón ahumado, queso, huevo frito y mayonesa en pan de molde.", en:"Smoked ham, cheese, fried egg and mayonnaise in sandwich bread.", eu:"Urdaiazpiko ketua, gazta, arrautza frijitua eta maionesa, ogi xerratan.", fr:"Jambon fumé, fromage, œuf au plat et mayonnaise en pain de mie."}},
    { id:"b5", cat:"bocatas", name:"Fórmula 1", price:13, fries:true, vegOption:true,
      d:{es:"Pechuga de pollo rebozada, lechuga, tomate, queso, champiñones y huevo.", en:"Breaded chicken breast, lettuce, tomato, cheese, mushrooms and egg.", eu:"Oilasko-bular arrautzatua, letxuga, tomatea, gazta, txanpinoiak eta arrautza.", fr:"Blanc de poulet pané, laitue, tomate, fromage, champignons et œuf."}},
    { id:"b6", cat:"bocatas", name:"Open", price:11,
      d:{es:"Bacon, queso, pimiento verde y huevo frito.", en:"Bacon, cheese, green pepper and fried egg.", eu:"Hirugiharra, gazta, piper berdea eta arrautza frijitua.", fr:"Bacon, fromage, poivron vert et œuf au plat."}},

    // PLATOS COMBINADOS
    { id:"c1", cat:"combinados", name:"Combinado 1", price:15,
      d:{es:"Lomo, croqueta, huevo y patatas fritas.", en:"Pork loin, croquette, egg and French fries.", eu:"Txerri-solomoa, kroketa, arrautza eta patata frijituak.", fr:"Filet de porc, croquette, œuf et frites."}},
    { id:"c2", cat:"combinados", name:"Combinado 2", price:15,
      d:{es:"Pechuga de pollo a la plancha, ensalada y patatas fritas.", en:"Grilled chicken breast, salad and French fries.", eu:"Oilasko-bularra plantxan, entsalada eta patata frijituak.", fr:"Blanc de poulet grillé, salade et frites."}},
    { id:"c3", cat:"combinados", name:"Combinado 3", price:15,
      d:{es:"Jamón serrano, huevo, croqueta y patatas fritas.", en:"Serrano ham, egg, croquette and French fries.", eu:"Urdaiazpiko serranoa, arrautza, kroketa eta patata frijituak.", fr:"Jambon serrano, œuf, croquette et frites."}},

    // POSTRES (no prices supplied)
    { id:"p1", cat:"postres", name:"Copa helada", price:null, d:{es:"", en:"Ice-cream sundae.", eu:"Izozki-kopa.", fr:"Coupe glacée."}},
    { id:"p2", cat:"postres", name:"Sorbete de limón al cava", price:null, d:{es:"", en:"Lemon sorbet with cava.", eu:"Limoi-sorbetea cavarekin.", fr:"Sorbet citron au cava."}},
    { id:"p3", cat:"postres", name:"Brownie con helado", price:null, d:{es:"", en:"Brownie with ice cream.", eu:"Brownie-a izozkiarekin.", fr:"Brownie et glace."}},
    { id:"p4", cat:"postres", name:"Tarta de queso", price:null, d:{es:"", en:"Cheesecake.", eu:"Gazta-tarta.", fr:"Gâteau au fromage."}},

    // CAFÉ E INFUSIÓN
    { id:"k1", cat:"cafe", name:"Café solo", price:1.7, d:{es:"", en:"Espresso.", eu:"Kafe hutsa.", fr:"Expresso."}},
    { id:"k2", cat:"cafe", name:"Café cortado", price:1.9, d:{es:"", en:"Espresso with a dash of milk.", eu:"Kafe ebakia.", fr:"Café noisette."}},
    { id:"k3", cat:"cafe", name:"Café con leche", price:2.2, d:{es:"", en:"Coffee with milk.", eu:"Esnedun kafea.", fr:"Café au lait."}},
    { id:"k4", cat:"cafe", name:"Café americano", price:1.7, d:{es:"", en:"Americano.", eu:"Kafe amerikarra.", fr:"Café allongé."}},
    { id:"k5", cat:"cafe", name:"Café con leche con Baileys", price:3.4, d:{es:"", en:"Coffee with milk and Baileys.", eu:"Esnedun kafea Baileysekin.", fr:"Café au lait au Baileys."}},
    { id:"k6", cat:"cafe", name:"Capuchino", price:3.5, d:{es:"", en:"Cappuccino.", eu:"Kaputxinoa.", fr:"Cappuccino."}},
    { id:"k7", cat:"cafe", name:"Variedad de té", price:2.2, veg:true, d:{es:"", en:"Selection of teas.", eu:"Te-aukera.", fr:"Sélection de thés."}},
    { id:"k8", cat:"cafe", name:"Cola Cao", price:2.7, d:{es:"", en:"Cola Cao chocolate milk.", eu:"Cola Cao txokolatezko esnea.", fr:"Cola Cao (lait chocolaté)."}},
    { id:"k9", cat:"cafe", name:"Vaso leche", price:2.0, d:{es:"", en:"Glass of milk.", eu:"Esne-basoa.", fr:"Verre de lait."}},
    { id:"k10",cat:"cafe", name:"Café con leche XL", price:3.8, d:{es:"", en:"Large coffee with milk.", eu:"Esnedun kafe handia.", fr:"Grand café au lait."}},
    { id:"k11",cat:"cafe", name:"Café solo doble carga", price:2.2, d:{es:"", en:"Double espresso.", eu:"Kafe huts bikoitza.", fr:"Double expresso."}},
    { id:"k12",cat:"cafe", name:"Adicional leche vegetal", price:0.2, d:{es:"", en:"Plant-based milk (extra).", eu:"Landare-esnea (gehigarria).", fr:"Supplément lait végétal."}},

    // REFRESCOS
    { id:"s1", cat:"refrescos", name:"Coca, Nestes, Aquarius, Kas", price:3.0, d:{es:"", en:"Soft drinks.", eu:"Freskagarriak.", fr:"Sodas."}},
    { id:"s2", cat:"refrescos", name:"Agua mineral", price:1.8, d:{es:"", en:"Still mineral water.", eu:"Ur minerala.", fr:"Eau minérale."}},
    { id:"s3", cat:"refrescos", name:"Zumo botella", price:2.8, d:{es:"", en:"Bottled juice.", eu:"Botilako zukua.", fr:"Jus en bouteille."}},
    { id:"s4", cat:"refrescos", name:"Batido chocolate", price:2.8, d:{es:"", en:"Chocolate milkshake.", eu:"Txokolate-irabiakia.", fr:"Milk-shake au chocolat."}},
    { id:"s5", cat:"refrescos", name:"Agua con gas", price:2.6, d:{es:"", en:"Sparkling water.", eu:"Ur gasduna.", fr:"Eau gazeuse."}},
    { id:"s6", cat:"refrescos", name:"Mosto", price:1.7, d:{es:"", en:"Grape juice.", eu:"Mahats-muztioa.", fr:"Jus de raisin."}},
    { id:"s7", cat:"refrescos", name:"Zumo naranja", price:3.6, d:{es:"", en:"Orange juice.", eu:"Laranja-zukua.", fr:"Jus d'orange."}},

    // EXTRAS (no prices supplied)
    { id:"x1", cat:"extras", name:"Mantequilla", price:null, d:{es:"", en:"Butter.", eu:"Gurina.", fr:"Beurre."}},
    { id:"x2", cat:"extras", name:"Mermelada", price:null, d:{es:"", en:"Jam.", eu:"Marmelada.", fr:"Confiture."}},
    { id:"x3", cat:"extras", name:"Tomate natural", price:null, d:{es:"", en:"Fresh tomato.", eu:"Tomate naturala.", fr:"Tomate fraîche."}},
    { id:"x4", cat:"extras", name:"Aguacate", price:null, d:{es:"", en:"Avocado.", eu:"Ahuakatea.", fr:"Avocat."}},
    { id:"x5", cat:"extras", name:"Huevo", price:null, d:{es:"", en:"Egg.", eu:"Arrautza.", fr:"Œuf."}},
    { id:"x6", cat:"extras", name:"Bacon", price:null, d:{es:"", en:"Bacon.", eu:"Hirugiharra.", fr:"Bacon."}},
    { id:"x7", cat:"extras", name:"Jamón serrano", price:null, d:{es:"", en:"Serrano ham.", eu:"Urdaiazpiko serranoa.", fr:"Jambon serrano."}},
    { id:"x8", cat:"extras", name:"Extra croissant", price:null, d:{es:"", en:"Extra croissant.", eu:"Croissant gehigarria.", fr:"Croissant supplémentaire."}}
  ],

  breakfastCombo: { name:"Desayuno Clásico", price:8 },

  gallery: [
    { src:"img/terrace-match.webp", sm:"img/terrace-match-sm.webp", g:"out", k:"g_match", w:1448, h:1086 },
    { src:"img/entrance.webp",      sm:"img/entrance-sm.webp",      g:"out", k:"g_entrance", w:1086, h:1448 },
    { src:"img/interior-flags.webp",sm:"img/interior-flags-sm.webp",g:"in",  k:"g_flags", w:1086, h:1448 },
    { src:"img/interior-screen.webp",sm:"img/interior-screen-sm.webp",g:"in",k:"g_screen", w:1086, h:1448 },
    { src:"img/logo-screen.webp",   sm:"img/logo-screen.webp",      g:"in",  k:"g_logo", w:396, h:330 },
    { src:"img/terrace-day.webp",   sm:"img/terrace-day-sm.webp",   g:"out", k:"g_terrace", w:1086, h:1448 },
    { src:"img/plate.webp",         sm:"img/plate-sm.webp",         g:"food",k:"g_plate", w:1170, h:1553 },
    { src:"img/toast.webp",         sm:"img/toast-sm.webp",         g:"food",k:"g_toast", w:1170, h:1677 }
  ]
};
