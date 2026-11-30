"""
conceptos_extra.py — Ampliación del diccionario (v2).

Agrega conceptos nuevos y más palabras a los conceptos que ya existían en conceptos.py.
Reglas de seguridad (para no romper nada):
  - Una palabra solo puede pertenecer a UN concepto: si ya la tiene otro, esta se omite.
  - Si la palabra es el nombre de una nota (por ejemplo "margarita"), se omite para no tapar a la nota
    específica, salvo que el concepto sea de tipo "ingrediente".
  - Lo omitido se guarda en omitidas.txt para revisarlo.
Los acordes deben existir en los datos de Fragrantica (el constructor lo verifica).
"""
import os, re, unicodedata


def _n(s):
    t = unicodedata.normalize("NFD", s.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return " ".join(re.sub(r"[^a-z0-9\s]", " ", t).split())


# ----------------------------------------------------------------------------------------------
# 1. MÁS PALABRAS PARA CONCEPTOS QUE YA EXISTÍAN
# ----------------------------------------------------------------------------------------------
AGREGAR = {
    # errores de escritura frecuentes (se agregan a mano porque el corrector automático no toca palabras cortas)
    "sexy": ["sexi", "sexxy", "sesy", "sexsi", "sexi", "pasional", "apasionado", "lujuria", "lujurioso", "tentador", "tentacion",
             "excitante", "afrodisiaco", "provoca", "coqueta", "sugerente", "insinuante", "intimidad", "sensuales"],
    "seductor": ["encantador", "encantadora", "cautivar", "conquista", "embrujo", "embrujar", "hechizo", "hechizante",
                 "atrapante", "enamorar", "enloquecer", "volver loco", "magnetismo", "irresistibles"],
    "romantico": ["romanticos", "romantica", "amorosa", "amoroso", "novios", "noviazgo", "pareja", "aniversario",
                  "besos", "beso", "cena romantica", "corazon", "cursi", "dulce y tierno", "enamoramiento",
                  "primera cita", "declaracion", "serenata", "te amo", "mi amor", "carino", "ramo de rosas",
                  "velas", "vela", "a la luz de las velas", "luz de velas", "cena con velas"],
    "elegante": ["elegantes", "clase", "senorial", "etiqueta", "traje", "smoking", "vestido de noche",
                 "alfombra roja", "sofisticada", "exquisito", "exquisita", "impecable", "gala", "opera",
                 "alta costura", "pasarela", "refinada", "distincion", "porte", "estilo clasico", "atemporal"],
    "lujoso": ["adinerado", "joya", "joyas", "oro", "diamante", "diamantes", "yate", "suntuoso", "costoso",
               "carisimo", "exclusividad", "nicho", "alta gama", "gran lujo", "hotel de lujo", "ricachon",
               "multimillonario", "mansion", "palacio"],
    "fresco": ["fresko", "fesco", "fresquesito", "frescor", "fresquecito", "ventilado", "viento", "brisa fresca", "airecito", "cristalino",
               "despejado", "revitalizante", "refrescar", "frescas", "frescos", "fresca", "limpieza fresca",
               "agua fresca", "mañana fresca", "rocio de la manana", "ligero y fresco", "aire puro"],
    "limpio": ["limpiecito", "lavanderia", "sabana", "sabanas", "ropa recien lavada", "recien duchado", "ducha",
               "banarse", "bano", "banado", "regaderazo", "blancura", "higienico", "desinfectante", "cloro",
               "lavado", "sabanas limpias", "jabon de barra", "limpia", "limpios", "limpias", "pañuelo limpio",
               "toallas", "camisa limpia", "planchado", "perfume de ropa", "lavar", "lavada"],
    "calido": ["tibio", "tibia", "manta", "abrigo", "hogar", "casita", "cobijita", "acurrucado", "acurrucarse",
               "calidos", "calidas", "calida", "envolvente", "envolventes", "abrigadora", "arropador", "arropar", "estufa", "radiador"],
    "frio": ["fria", "frios", "frias", "escarcha", "congelante", "iceberg", "antartida", "artico", "fresquisimo",
             "gélido", "helada", "helados", "frio polar", "invernal"],
    "intenso": ["intensa", "intensos", "intensas", "fuertes", "dominante", "imponente", "agresivo", "agresiva",
                "contundente", "llamativo", "extravagante", "audaz", "larga duracion", "duracion", "fijacion",
                "estela", "huella", "rastro", "se huela de lejos", "que dure todo el dia", "persistente",
                "tenaz", "protagonista", "sobresaliente"],
    "suave": ["suaves", "suavecito", "sencillo", "simple", "pasivo", "discreta", "discretos", "sutiles", "sutileza",
              "delicadeza", "ligera", "ligeros", "ligeras", "sobrio", "natural", "naturales", "segunda piel",
              "como piel", "piel con piel", "nube", "algodonoso", "poco intenso", "bajo perfil", "tranquilo y suave"],
    "misterioso": ["misteriosa", "misteriosos", "oscura", "oscuros", "penumbra", "sombra", "sombras", "vampiro",
                   "brujo", "hechicera", "ocultismo", "enigma", "incognita", "tenebroso", "tenebrosa", "goth",
                   "esoterico", "alquimia", "pocion", "pociones", "embrujado", "fantasma", "fantasmas", "cripta",
                   "castillo", "halloween", "dia de brujas", "tarot", "ritual oscuro", "noche oscura"],
    "alegre": ["alegria", "contento", "contenta", "entusiasta", "entusiasmo", "festivo", "burbujeante", "vivaz",
               "jovial", "sonriente", "sonrisa", "carcajada", "chispa", "dichoso", "gozo", "jolgorio", "optimismo",
               "positivo", "positiva", "buena vibra", "buenas vibras", "vitalidad", "vital", "lleno de vida"],
    "energetico": ["energizante", "motivador", "fuerza", "atleta", "atletico", "crossfit", "ejercicio", "entrenar",
                   "entrenamiento", "maraton", "bicicleta", "ciclismo", "futbol", "cancha", "tonificante",
                   "despierto", "deportista", "deportes", "corredor", "sudar", "pesas", "yoga intenso", "nadar"],
    "relajante": ["relajar", "relajarse", "relajada", "relajadas", "serenidad", "serena", "bienestar", "wellness",
                  "aromaterapia", "terapia", "descansar", "sueno", "siesta", "hamaca", "tina", "banera", "sauna",
                  "vapor", "bano de burbujas", "burbujas", "sin estres", "desestresar", "antiestres", "calmante",
                  "tranquilizante", "reposo", "paz mental", "mindfulness"],
    "juvenil": ["jovenes", "chicos", "teen", "teenager", "preparatoria", "secundaria", "universitario",
                "universitaria", "estudiante", "estudiantes", "kawaii", "y2k", "cool", "adolescentes", "quinceanera",
                "prepa", "fresa", "primaria", "pubertad", "juventud", "veinteanero", "veinteanera"],
    "maduro": ["maduros", "adulta", "adultos", "mayor", "experimentado", "autoridad", "jefe", "jefa", "director",
               "directora", "gerente", "negocios", "empresario", "empresaria", "viejito", "serio",
               "serios", "respetable", "clasico y serio", "caballero maduro", "pasados los 40", "cuarenton"],
    "trabajo": ["laboral", "empleo", "reunion", "reuniones", "cliente", "clientes", "presentacion", "corporativo",
                "empresa", "office", "colegio", "clase", "oficinista", "cubiculo", "cotidiano", "uso diario",
                "uso cotidiano", "dia laboral", "jornada", "juntas", "trabajar", "chamba", "chambear",
                "entrevista de trabajo", "para el trabajo", "uniforme"],
    "dulce": ["dulse", "dulsce", "dulsito", "dulsecito", "dulcesito", "dulces", "azucarada", "azucaradas", "caramelizado", "almibar", "jarabe", "sirope", "merengue",
              "pastelito", "confiteria", "candy", "sweet", "empalagosa", "mermelada", "jalea", "compota", "dulzor",
              "dulcero", "dulceria", "dulce de feria", "algodon", "melcocha", "piloncillo", "panela", "azucar morena",
              "caramelo derretido", "glaseado", "betun", "fondant"],
    "amargo": ["amargos", "amarga", "amargas", "bitter", "quinina", "aperitivo", "campari", "vermut", "amaro",
               "agua tonica", "amargor", "cascara amarga", "cacao amargo", "cafe amargo", "sabor amargo"],
    "acido": ["acida", "acidos", "acidas", "vinagre", "tamarindo", "agridulce", "punzante", "vinagreta", "acidulo",
              "agrio", "agria", "agrios", "verde acido", "sour", "limon exprimido"],
    "salado": ["salada", "salados", "saladas", "salobre", "salmuera", "saladito", "yodo", "yodado", "iodo",
               "sal marina", "sabor salado", "a sal"],
    "especiado": ["especiada", "especiadas", "especiados", "condimento", "condimentos", "sazon", "especieria",
                  "curry", "comino", "paprika", "chile", "chiles", "chile en polvo", "picosa", "tandoori", "masala",
                  "garam masala", "picositos", "picante suave", "pimienta y especias", "especias calidas"],
    "cremoso": ["cremosa", "cremosos", "lactea", "lacteo", "lactico", "lechosa", "yogur", "yogurt", "natilla",
                "budin", "pudin", "batido", "malteada", "atole", "espumoso", "mantecado", "flan cremoso",
                "crema suave", "lechita", "leche tibia"],
    "afrutado": ["afrutada", "afrutados", "afrutadas", "frutales", "fruta fresca", "jugo", "jugos", "licuado",
                 "smoothie", "ensalada de frutas", "macedonia", "frutero", "huerto de frutas", "pulpa", "jugosa",
                 "fruta madura", "fruta de temporada", "mercado de frutas", "fruteria"],
    "citrico": ["citrica", "citricas", "naranjada", "agua fresca de limon", "citricos frescos", "cascara de citricos",
                "jugo de limon", "esencia citrica", "citrus fresco"],
    "ahumado": ["ahumada", "ahumados", "humosa", "incendio", "cenizas", "ceniza", "carbonizado", "asado",
                "carne asada", "parrilla", "barbacoa", "bbq", "fogon", "lena", "chispas", "brasa", "tizon",
                "madera quemada", "papel quemado", "cigarro apagado", "olor a quemado", "campamento nocturno"],
    "floral": ["florales", "floreado", "florecido", "petalos", "petalo", "capullo", "capullos", "campo de flores",
               "ramo de flores", "flores frescas", "corona de flores", "girasol", "girasoles", "tulipan", "tulipanes",
               "orquidea", "orquideas", "hortensia", "hortensias", "amapola", "amapolas", "dalia", "dalias",
               "clavel", "claveles", "narciso", "narcisos", "crisantemo", "buganvilia", "cempasuchil", "azalea",
               "camelia", "begonia", "petunia", "gladiola", "alcatraz", "nochebuena", "jardin de flores",
               "mercado de flores", "florista", "arreglo floral", "pétalos"],
    "amaderado": ["amaderada", "amaderados", "amaderadas", "maderero", "lena", "aserradero", "viruta", "virutas",
                  "madera tallada", "madera seca", "carpintero", "ebanisteria", "tabla", "tablas", "barrica",
                  "barriles de roble", "tonel", "troncos", "madera noble", "leño", "madera cortada"],
    "verde": ["verdes", "verdosa", "verdoso", "hojas verdes", "tallos", "ramas", "ramitas", "pasto cortado",
              "cesped mojado", "ensalada", "lechuga", "vegetales", "verduras", "verdura", "hoja", "follaje",
              "brote", "brotes", "savia", "clorofila", "recien cortado", "recien podado"],
    "herbal": ["herbales", "herbolario", "yerbas", "yerba", "yerbabuena", "te de hierbas", "infusiones",
               "tisana", "remedio casero", "medicinal", "boticario", "herbolaria", "hierbas aromaticas",
               "hierbas frescas", "jardin de hierbas", "romero fresco", "huerto de hierbas"],
    "polvoso": ["polvosa", "polvosos", "talquito", "polvos", "polvera", "base de maquillaje", "rubor", "brocha",
                "brochas", "tocador antiguo", "mesita de maquillaje", "perfumado de polvo", "polvo de arroz",
                "polvo facial", "empolvada", "maquillarse", "cosmeticos"],
    "animal": ["animales", "animalicos", "salvajes", "bestia salvaje", "piel de animal", "pelaje", "felino",
               "felinos", "pantera", "tigre", "leon", "lobo", "cuero crudo", "almizcle animal", "cabra",
               "establo", "sudoroso", "sudorosa", "cuerpo", "piel desnuda", "piel tibia"],
    "metalico": ["metalica", "metalicos", "metalicas", "hierro", "cobre", "bronce", "plata", "lata", "latas",
                 "cuchillo", "navaja metalica", "tornillo", "herramienta", "herramientas", "ferreteria",
                 "chatarra", "oxido", "oxidado", "cadena", "cadenas", "armadura", "espada"],
    "mineral": ["minerales", "pedregoso", "rocoso", "grava", "guijarros", "guijarro", "cantera", "marmol",
                "granito", "piedra pulida", "sal de roca", "roca humeda", "piedra caliente", "cueva humeda",
                "caliza", "pizarra", "cuarzo", "cristal de roca"],
    "playa": ["plya", "paya", "plalla", "playaa", "caminar por la playa", "caminata en la playa", "orilla del mar", "sal y arena", "toalla de playa",
              "sombrilla", "palapa", "caracol", "caracoles", "conchas de mar", "surfista", "costero", "costera",
              "litoral", "malecon", "balneario", "riviera", "maldivas", "bahamas", "tulum", "cabo", "mazatlan",
              "puerto vallarta", "playa del carmen", "cozumel", "huatulco", "zihuatanejo", "playas", "mar y arena",
              "bikini", "traje de bano", "chanclas", "sandalias de playa", "arenoso", "arenosa", "bronceado",
              "broncearse", "bronceada", "protector solar", "crema solar", "vacaciones en la playa"],
    "mar": ["navegar", "navegando", "marinero", "pesca", "pescador", "pescar", "pez", "peces", "buceo", "bucear",
            "submarino", "mar abierto", "agua salada", "agua de mar", "regata", "crucero", "faro", "naufragio",
            "sailing", "salitre marino", "marejada", "marea", "mareas", "bote", "botes", "lancha", "lanchas",
            "yate de vela", "muelle viejo", "puerto pesquero", "ostras", "mariscos", "marisco"],
    "montana": ["montaña", "montanya", "motana", "himalaya", "andes", "pico", "picos", "altura", "altitud", "glaciar", "valle", "canon",
                "acantilado", "excursionismo", "trekking", "hiking", "cima", "ladera", "altiplano", "paramo",
                "nevada", "pico nevado", "aire de altura", "alpinismo", "montanismo", "escalada", "escalar"],
    "bosque": ["bosqe", "bosuqe", "boscoso", "boscosa", "robledo", "hongos", "setas", "champinones", "sendero", "senderos",
               "lenador", "hacha", "bosque encantado", "musgoso", "musgosa", "helechos", "helecho", "enredadera",
               "caminata por el bosque", "bosque de pinos", "bosque nublado", "tronco caido", "corteza",
               "cortezas", "hojas caidas", "sotobosque", "arboleda", "alameda", "selva fria"],
    "tierra": ["tiera", "tierrra", "tierra seca", "huerto", "huerta", "hortaliza", "cultivo", "cultivar", "sembrar", "siembra",
               "maceta", "macetas", "composta", "abono", "raices", "raiz", "excavar", "minero", "mina", "cueva",
               "cuevas", "subterraneo", "terrenal", "terrosa", "terrosos", "suelo humedo", "tierra de jardin",
               "tierra negra", "tierra fertil", "jardineria", "lombriz", "lombrices", "tierra recien removida"],
    "jardin": ["jardineria", "jardinero", "jardinera", "podar", "manguera", "terraza", "balcon", "quinta",
               "jardin botanico", "cenador", "fuente", "fuentes", "pergola", "jardin secreto", "jardin de rosas",
               "jardin japones", "arriate", "setos", "seto", "rosal", "invernadero de flores", "plantitas"],
    "campo": ["campesino", "campesina", "campirano", "rural", "vaca", "vacas", "cosecha", "cosechar", "trigo",
              "maiz", "milpa", "granero", "tractor", "pastizal", "ganado", "borrego", "borregos", "oveja",
              "ovejas", "pueblo", "pueblito", "pueblos", "provincia", "campiña", "campina", "vida de campo",
              "casa de campo", "casita de campo", "finca", "hacienda vieja"],
    "desierto": ["cactus", "nopal", "nopales", "agave", "sahara", "egipto", "piramides", "camello", "camellos",
                 "faraon", "sultan", "jeque", "harem", "alfombra persa", "persa", "persia", "turco", "turquia",
                 "estambul", "tunez", "majlis", "narguile", "shisha", "hookah", "oriente", "arabian",
                 "emiratos", "bakhoor", "bukhoor", "attar", "perfumeria arabe", "duna", "arena del desierto",
                 "noche arabe", "mil y una noches", "aladino", "caravana", "marrakech", "casablanca"],
    "ciudad": ["metropolis", "avenida", "autopista", "semaforo", "taxi", "autobus", "camion urbano", "estacion",
               "banqueta", "neon", "luces de neon", "vida nocturna", "downtown", "urbe", "megalopolis", "cdmx",
               "ciudad de mexico", "manhattan", "tokio", "londres", "gran ciudad", "lluvia en la ciudad",
               "calles", "callejon", "callejones", "puente", "puentes", "ruido de ciudad", "trafico pesado"],
    "tropical": ["caribeno", "caribena", "tropicales", "tropico", "cocotero", "cocoteros", "flor tropical",
                 "hibisco", "hibiscus", "guacamaya", "tucan", "loro", "bali", "hawaiano", "hawaiana", "luau",
                 "paraiso tropical", "isla desierta", "cocteles tropicales", "fruta tropical", "tropicalon"],
    "panaderia": ["bizcocho", "bizcochos", "pan recien horneado", "recien horneado", "horneado", "horneada",
                  "hojaldre", "croissant", "cuernito", "cuernitos", "bolillo", "bolillos", "telera", "pan de muerto",
                  "pastelero", "pastelera", "repostero", "cupcake", "cupcakes", "muffin", "galletitas", "donas",
                  "dona", "donut", "donuts", "churro", "churros", "masa", "harina", "levadura", "amasar", "amasado",
                  "tarta", "tartas", "pay", "strudel", "hot cakes", "hotcakes", "waffle", "waffles", "crepa",
                  "crepas", "pan tostado", "pan caliente", "horno de pan", "panadero", "panadera", "pasteleria fina"],
    "cafeteria": ["cafeterias", "cafe de especialidad", "cappuccino", "capuccino", "frappe", "frapuccino",
                  "taza de cafe", "cafe recien hecho", "cafe recien molido", "granos tostados", "tostado",
                  "coffee break", "cafe de la manana", "cafe con leche", "expresso", "macchiato", "cortado",
                  "cafe americano", "cafe negro", "cafe de olla caliente"],
    "bar": ["pub", "taberna", "cocteleria", "coctelera", "mixologia", "bartender", "barra", "barman",
            "after office", "happy hour", "chupes", "shots", "mezcaleria", "mezcalero", "sake", "borracho",
            "borrachera", "resaca", "licoreria", "cervecería", "noche de tragos", "ron con cola", "cubas"],
    "templo": ["convento", "capilla", "parroquia", "sacristia", "monja", "monjas", "monje", "monjes", "rosario",
               "rezo", "oracion", "oraciones", "plegaria", "cirio", "cirios", "budismo", "budista",
               "hinduismo", "pagoda", "santuario", "peregrinacion", "mezquita", "sinagoga", "comunion",
               "misa de domingo", "procesion", "semana santa", "virgen", "santo", "santos", "devocion", "altar"],
    "biblioteca": ["libreria", "librerias", "libreria antigua", "libro nuevo", "hoja de libro", "paginas",
                   "pagina", "novela", "lectura", "leer", "lectores", "lector", "escritor", "poeta", "poesia",
                   "pluma", "plumas", "escribir", "maquina de escribir", "archivo", "archivos", "sala de lectura",
                   "biblioteca antigua", "silencio", "silenciosa", "susurros", "susurro", "estudiar", "estudiando",
                   "tarea", "examen", "apuntes", "pergamino", "pergaminos", "tinta china", "cuaderno nuevo",
                   "libreta nueva", "papeleria", "recien impreso", "papel nuevo", "enciclopedia"],
    "verano": ["playero", "playeros", "traje de bano de verano", "canicula", "parrillada", "dias de sol",
               "sol de verano", "verano eterno", "calor de verano", "tarde de verano", "bronceador", "sandia fresca",
               "helado de verano", "paleta helada", "limonada helada", "alberca con cloro", "vacaciones de verano",
               "never ending summer", "verano sin fin"],
    "invierno": ["bufanda", "abrigo grueso", "nevar", "ski", "esqui", "esquiar", "chocolate caliente invernal",
                 "pino de navidad", "regalos", "villancico", "villancicos", "reno", "renos", "santa claus",
                 "papa noel", "nochebuena", "noche buena", "cena navidena", "ponche de frutas", "cabana nevada",
                 "invernal frio", "diciembre frio", "enero", "nieve en la ventana"],
    "primavera": ["flores de primavera", "florecen", "nacimiento", "brotar", "picnic", "mariposa", "mariposas",
                  "colibri", "primavera temprana", "dia de primavera", "cerezos", "cerezo en flor", "capullos nuevos",
                  "renacer", "renovacion", "abril florido", "mayo florido", "mañana de primavera", "parque en primavera"],
    "otono": ["hojas caidas", "calabaza", "calabazas", "sueter", "otono frio", "tarde de otono", "cosecha de otono",
              "castanas", "castana", "ciruelas secas", "nueces de otono", "leña de otono", "septiembre", "lluvia de otono",
              "hojas amarillas", "hojas naranjas", "caer de las hojas", "manzanas asadas", "cafe de otono",
              "pay de calabaza", "pumpkin spice", "autumn"],
    "noche": ["noce", "nochee", "noche cerrada", "bar de noche", "fiesta nocturna", "cita nocturna", "salir de fiesta", "trasnochar", "oscuridad",
              "estrellas", "bajo las estrellas", "luz de luna", "luna llena", "cielo estrellado", "vida nocturna",
              "nocturnas", "nocturnos", "cielo nocturno", "noche estrellada", "tarde noche", "de madrugada",
              "noche de verano", "noche de invierno", "club nocturno", "after party", "after"],
    "dia": ["madrugar", "rayos de sol", "cielo azul", "luz del dia", "amanecer fresco", "dia soleado",
            "dia claro", "dia despejado", "a pleno sol", "mediodia soleado", "de dia", "diurno", "diurna",
            "hora del desayuno", "primera hora", "al despertar", "despertar tranquilo"],
    "atardecer": ["hora dorada", "sunset", "cielo naranja", "tarde de verano", "dorado atardecer", "sol poniente",
                  "anaranjado", "la hora azul", "ultima luz", "ultimos rayos", "sol bajo", "puesta del sol",
                  "tarde dorada", "atardeceres", "caer la tarde", "al caer la tarde"],
    "fiesta": ["baile", "bailar", "disco", "discoteca", "concierto", "festival", "rave", "karaoke", "musica",
               "cumple", "cumpleanos feliz", "quinceanera", "quince anos", "xv anos", "despedida",
               "despedida de soltera", "cotorreo", "convivio", "convivencia", "serpentinas", "confeti",
               "globos", "pastel de cumpleanos", "velitas", "brindar", "brindemos", "festejar", "celebrar",
               "fiesta de gala", "reunion de amigos", "noche de fiesta", "reventar"],
    "boda": ["matrimonio", "esposa", "esposo", "luna de miel", "anillo", "anillo de compromiso", "compromiso",
             "vestido de novia", "ramo de novia", "dama de honor", "banquete", "boda en la playa", "boda de dia",
             "casarse", "casamiento civil", "novios felices", "recien casados", "bodas", "arreglo de boda"],
    "abuela": ["abuelas", "casa de la nana", "casa vieja", "casa antigua", "cajon de ropa", "baul", "baules",
               "naftalina", "closet", "cocina de la abuela", "mantel", "tejido", "tejer", "crochet", "estambre",
               "sala de la abuela", "dulces de la abuela", "mecedora", "cuarto de la abuela", "cajon de la abuela",
               "rebozo", "delantal", "casa de campo de la abuela", "tia abuela", "recuerdos de la abuela",
               "bisabuela", "como mi abuela", "ropa de abuela", "olor a viejo agradable"],
    "abuelo": ["viejito", "anciano", "caballero antiguo", "barba", "barbas", "afeitado", "navaja", "brocha de afeitar",
               "locion para afeitar", "agua de colonia", "papi", "taller del abuelo", "relojero", "bisabuelo",
               "caballero clasico", "como mi abuelo", "como mi papa", "caballero de la vieja escuela",
               "colonia clasica", "colonia de siempre", "padre", "papa", "mi papa", "mi padre"],
    "bebe": ["bebes", "recien nacidos", "guarderia", "mamila", "biberon", "panales", "chupon", "sonaja",
             "carriola", "bebe recien banado", "cobijita de bebe", "ropita de bebe", "cuarto del bebe",
             "ninos pequenos", "bebito", "bebita", "talco de bebe", "piel de bebe", "recien nacido"],
    "mama": ["mami", "mamacita", "mamita", "dia de las madres", "madrecita", "casa de mama", "mi mama",
             "mi madre", "cuidado", "cuidar", "proteccion", "carino maternal", "abrazo de mi mama",
             "mama cocinando", "senora elegante", "mama joven"],
    "masculino": ["masculinos", "para caballeros", "varon", "hombres", "gentleman", "caballeroso",
                  "barbudo", "viril", "virilidad", "masculina", "para chicos", "para el novio", "para mi esposo",
                  "para mi papa", "para mi novio", "para mi hermano", "de hombre", "perfume de hombre"],
    "femenino": ["femeninas", "para dama", "damas", "mujeres", "para chicas", "senora", "senorita", "feminidad",
                 "diva", "reina", "de mujer", "perfume de mujer", "para mi novia", "para mi esposa", "para mi mama",
                 "para mi hermana", "para mi amiga", "femeninos", "para ellas", "señorita"],
    "unisex": ["para cualquiera", "para los dos", "genderless", "neutral", "androgino", "andrógino", "para compartir",
               "para todos los generos", "sin etiquetas", "de cualquiera", "para quien sea", "mixto"],
    "sandalo": ["madera de sandalo", "sandalo cremoso", "sandalo suave"],
    "cuero": ["chamarra", "chaqueta", "cinturon de cuero", "zapatos de cuero", "carro nuevo", "coche nuevo",
              "interior de auto", "interior de coche", "asientos de cuero", "auto nuevo", "silla de cuero",
              "sillon de cuero", "guantes", "billetera", "guarnicion", "talabarteria", "motociclista", "cuero negro"],
    "tabaco": ["tabacos", "tabaquero", "tabaqueria", "cigarros", "cigarrillos", "pipa de tabaco", "humo de tabaco",
               "fumador", "fumar", "fumando", "habanos", "hoja de tabaco", "tabaco dulce", "casa de tabaco"],
    "cafe": ["cafes", "cafecito", "cafesito", "cafe de olla", "granos de cafe", "cafe molido", "cafe tostado",
             "espresso", "expreso"],
    "pachuli": ["pachulis", "pachulí", "patchouli", "patchuli", "hippies", "hippie", "hippy", "boho", "bohemio"],
    "pino": ["pinos", "pinar", "abeto", "abetos", "enebro", "cipres", "sabino", "conifera", "coniferas",
             "arbol de navidad natural", "resina de pino", "aguja de pino", "agujas de pino"],
    "eucalipto": ["eucaliptos", "vaporub", "alcanfor", "menthol", "mentol suave", "balsamo", "balsamo tigre",
                  "pomada", "pomada mentolada", "ungüento", "unguento", "resfriado", "gripa", "congestion"],
}

# ----------------------------------------------------------------------------------------------
# 2. CONCEPTOS NUEVOS
# ----------------------------------------------------------------------------------------------
NUEVOS = {
    # ---- emociones y estados
    "nostalgia": {"tipo": "sensacion",
        "sinonimos": ["nostalgia", "nostalgico", "nostalgica", "melancolia", "melancolico", "melancolica",
                      "anoranza", "anorar", "anoro", "de antes", "otros tiempos", "viejos tiempos", "de epoca",
                      "epoca dorada", "recuerdo lejano", "pasado", "tiempos pasados", "antano", "retrospectiva",
                      "recordar con carino", "fotos viejas", "album de fotos", "polaroid", "cinta de casete",
                      "casete", "tocadiscos", "viejos recuerdos", "evocador", "evocar"],
        "acordes": {"powdery": 0.8, "musky": 0.6, "iris": 0.5, "aldehydic": 0.4, "violet": 0.4, "woody": 0.3},
        "semillas": ["iris", "violet", "heliotrope", "orris"]},
    "tristeza": {"tipo": "sensacion",
        "sinonimos": ["triste", "tristeza", "tristes", "llorar", "llanto", "lagrimas", "depresion", "deprimido",
                      "deprimida", "soledad", "vacio", "vacia", "gris", "dolor", "duelo", "luto",
                      "desamor", "corazon roto", "desilusion", "decepcion", "gloomy", "sombrio y triste",
                      "dia gris", "melancolico y lluvioso", "abatido", "apagado", "desanimado"],
        "acordes": {"earthy": 0.6, "mossy": 0.5, "aquatic": 0.4, "musky": 0.4, "green": 0.3, "metallic": 0.3},
        "semillas": ["petrichor", "moss", "rain notes"]},
    "rebelde": {"tipo": "sensacion",
        "sinonimos": ["rebelde", "rebeldia", "rock", "rockero", "rockera", "punk", "motero", "motera", "moto",
                      "motocicleta", "rudo", "callejero", "tatuajes", "tatuado", "vandalo", "grafiti", "graffiti",
                      "malote", "bad boy", "peligroso", "peligro", "peligrosa", "delincuente", "contestatario",
                      "transgresor", "indomable", "salvaje y libre", "heavy metal", "metalero", "trapero", "reggaeton",
                      "hip hop", "rap", "skate", "skater", "patineta"],
        "acordes": {"leather": 1, "smoky": 0.6, "tobacco": 0.5, "animalic": 0.4, "metallic": 0.3, "woody": 0.3},
        "semillas": ["leather", "birch tar", "tobacco"]},
    "inocente": {"tipo": "sensacion",
        "sinonimos": ["inocente", "inocencia", "angelical", "angel", "angeles", "celestial", "cielo", "nubes",
                      "puro y limpio", "pureza", "casto", "virginal", "pura", "dulzura infantil", "delicada flor",
                      "angelito", "etereo", "eterea", "angelical y suave"],
        "acordes": {"powdery": 0.8, "white floral": 0.5, "musky": 0.5, "soapy": 0.4, "aldehydic": 0.3},
        "semillas": ["musk", "cotton flower", "lily-of-the-valley"]},
    "infancia": {"tipo": "persona",
        "sinonimos": ["infancia", "nino", "nina", "ninos", "ninas", "ninez", "juguete", "juguetes", "plastilina",
                      "crayones", "crayola", "recreo", "columpio", "kinder", "jardin de ninos", "pinata",
                      "feria", "dulces de feria", "parque de diversiones", "carrusel", "payaso", "circo", "globo",
                      "cuando era nino", "cuando era nina", "mi infancia", "de chiquito", "de chiquita",
                      "cumpleanos infantil", "fiesta infantil", "caricaturas", "dibujos animados", "pegatinas",
                      "stickers", "gelatina", "gomitas de colores", "chupa chups", "paleta de caramelo"],
        "acordes": {"sweet": 1, "powdery": 0.5, "fruity": 0.5, "vanilla": 0.4, "plastic": 0.3},
        "semillas": ["cotton candy", "bubble gum", "marshmallow"]},
    "libertad": {"tipo": "sensacion",
        "sinonimos": ["aventura", "aventurero", "aventurera", "viaje", "viajes", "viajar", "mochila", "exploracion",
                      "explorar", "libertad", "libre", "nomada", "road trip", "carretera", "camino", "descubrir",
                      "expedicion", "mochilero", "mochilera", "campamento de aventura", "safari", "viajero",
                      "viajera", "turista", "pasaporte", "maleta", "volar", "avion", "aeropuerto", "horizonte",
                      "sin rumbo", "sin limites", "espiritu libre"],
        "acordes": {"woody": 0.6, "earthy": 0.5, "aromatic": 0.5, "green": 0.4, "leather": 0.3, "fresh spicy": 0.4},
        "semillas": ["vetiver", "cedar", "juniper"]},
    "fantasia": {"tipo": "sensacion",
        "sinonimos": ["fantasia", "sonar", "sueno de nina", "onirico", "onirica", "hadas", "hada", "unicornio",
                      "arcoiris", "cuento", "cuentos", "princesa", "cuento de hadas", "magico y dulce",
                      "fantasioso", "imaginacion", "imaginario", "pais de las maravillas", "alicia", "nubes de azucar",
                      "mundo de ensueno", "ensueno", "sueno", "suenos", "reino", "castillo de princesa", "disney"],
        "acordes": {"sweet": 0.6, "powdery": 0.6, "fruity": 0.4, "white floral": 0.4, "musky": 0.4},
        "semillas": ["cotton candy", "marshmallow", "violet"]},
    # ---- olores no tradicionales (acordes raros de Fragrantica)
    "taller": {"tipo": "lugar",
        "sinonimos": ["sucio", "sucia", "grasa", "grasoso", "grasosa", "aceite de motor", "taller", "mecanico",
                      "mecanica", "motor", "gasolinera", "gasolina", "llantas", "llanta", "neumatico", "hule",
                      "caucho", "goma", "goma de borrar", "tinte", "petroleo", "diesel", "combustible",
                      "refineria", "fabrica", "industria", "industrial", "garaje", "garage", "autopartes", "lubricante"],
        "acordes": {"rubber": 1, "gasoline": 0.8, "metallic": 0.5, "oily": 0.6, "smoky": 0.3, "plastic": 0.4,
                    "asphault": 0.5},
        "semillas": ["rubber", "gasoline", "asphalt"]},
    "plastico": {"tipo": "sabor",
        "sinonimos": ["plastico", "plastica", "plasticos", "vinilo", "vinil", "disco de vinilo", "disco de vinil",
                      "muneca", "barbie", "tupper", "unicel", "empaque", "burbuja de plastico", "envoltura",
                      "celofan", "bolsa de plastico", "nuevo de paquete", "recien desempacado", "lego", "legos",
                      "pelota de goma", "inflable", "inflables", "globo de hule"],
        "acordes": {"plastic": 1, "vinyl": 1, "rubber": 0.5},
        "semillas": ["plastic", "vinyl"]},
    "planchado": {"tipo": "sabor",
        "sinonimos": ["plancha", "planchar", "ropa planchada", "vapor de plancha", "calor de plancha", "tintoreria",
                      "ropa recien planchada", "camisa planchada", "planchador", "hierro caliente", "almidon",
                      "almidonado", "sabana planchada"],
        "acordes": {"hot iron": 1, "soapy": 0.5, "aldehydic": 0.4, "powdery": 0.3},
        "semillas": ["aldehydes", "cotton flower", "soap"]},
    "pegamento": {"tipo": "sabor",
        "sinonimos": ["pintura", "pintar", "barniz fresco", "solvente", "thinner", "tinner", "pegamento", "resistol",
                      "silicon", "pintura fresca", "recien pintado", "pintor", "brocha de pintor", "pintura de aceite",
                      "esmalte", "laca de unas", "acetona", "quitaesmalte", "manualidades", "pegar", "pegajoso",
                      "pegajosa", "cinta adhesiva", "diurex", "masking tape"],
        "acordes": {"industrial glue": 1, "varnish": 0.8, "oily": 0.2, "plastic": 0.3},
        "semillas": ["glue", "varnish"]},
    "cannabis": {"tipo": "sabor",
        "sinonimos": ["mota", "marihuana", "marijuana", "cannabis", "porro", "canuto", "420", "weed", "ganja",
                      "mota verde", "hierba mala", "fumar mota", "dispensario", "cbd", "hachis", "hash", "yerba mala"],
        "acordes": {"cannabis": 1, "green": 0.5, "herbal": 0.4, "earthy": 0.3, "smoky": 0.3},
        "semillas": ["cannabis"]},
    "anis": {"tipo": "sabor",
        "sinonimos": ["anis", "anisado", "anisada", "regaliz", "licor de anis", "absenta", "ajenjo", "pastis",
                      "sambuca", "ouzo", "arak", "hinojo", "badiana", "anis estrellado", "dulce de regaliz",
                      "caramelo de anis", "palo de regaliz", "pastis frances", "ricard"],
        "acordes": {"anis": 1, "herbal": 0.4, "sweet": 0.3},
        "semillas": ["anise", "licorice", "fennel", "star anise"]},
    "resina": {"tipo": "sabor",
        "sinonimos": ["terpenico", "terpenos", "resina", "resinoso", "resinosa", "trementina", "aguarras", "pegajoso de pino",
                      "savia de pino", "ambar fosil", "copal fresco", "elemi", "balsamico y resinoso", "resina fresca"],
        "acordes": {"terpenic": 1, "conifer": 0.6, "camphor": 0.4, "herbal": 0.3},
        "semillas": ["elemi", "turpentine", "pine"]},
    "guiso": {"tipo": "sabor",
        "sinonimos": ["salado culinario", "caldo", "sopa", "guiso", "guisado", "guisos", "umami", "salsa", "adobo",
                      "ajo", "cebolla", "tomate", "tomatillo", "apio", "cocinando", "recien cocinado", "olla",
                      "comida casera", "comida de la abuela", "sazonado", "sazonada", "comida", "cena caliente",
                      "puchero", "cocido", "estofado", "sofrito", "mole poblano", "cocina", "cocina casera"],
        "acordes": {"savory": 1, "herbal": 0.5, "aromatic": 0.4, "warm spicy": 0.3, "green": 0.3},
        "semillas": ["celery", "tomato leaf", "thyme"]},
    "arcilla": {"tipo": "sabor",
        "sinonimos": ["arcilla", "ceramica", "alfareria", "olla de barro", "barro cocido", "terracota", "terracotta",
                      "ladrillo", "ladrillos", "adobe", "tejas", "teja", "vasija", "vasijas", "ceramista", "torno",
                      "taller de ceramica", "greda", "yeso", "cal", "estuco", "pared de adobe", "casa de adobe"],
        "acordes": {"clay": 1, "earthy": 0.7, "mineral": 0.5},
        "semillas": ["clay", "earthy notes"]},
    "refresco": {"tipo": "sabor",
        "sinonimos": ["refresco", "refrescos", "soda", "cola", "coca cola", "coca-cola", "gaseosa", "pepsi",
                      "burbujas de refresco", "refresco de cola", "agua mineral", "agua con gas", "gaseoso", "gaseosa de cola",
                      "sprite", "fanta", "refresco frio", "chispa de refresco", "tehuacan", "topo chico", "jarritos"],
        "acordes": {"coca-cola": 1, "sweet": 0.5, "citrus": 0.3, "cinnamon": 0.3},
        "semillas": ["cola", "cola nut"]},
    "hospital": {"tipo": "lugar",
        "sinonimos": ["hospital", "clinica", "doctor", "doctora", "medico", "medica", "medicina", "medicinal fuerte",
                      "alcohol de farmacia", "botiquin", "vendas", "dentista", "consultorio", "farmacia", "enfermera",
                      "enfermero", "esteril", "esteril y limpio", "quirofano", "laboratorio", "desinfeccion", "antiseptico",
                      "gel antibacterial", "alcohol en gel", "mentol medicinal", "pastilla", "jarabe para la tos"],
        "acordes": {"camphor": 0.7, "alcohol": 0.5, "aldehydic": 0.4, "metallic": 0.3, "soapy": 0.3},
        "semillas": ["camphor", "aldehydes", "eucalyptus"]},
    "jazz": {"tipo": "lugar",
        "sinonimos": ["jazz", "club de jazz", "saxofon", "saxofonista", "blues", "bar de jazz", "musica en vivo",
                      "trompeta", "piano bar", "cabaret", "bohemia nocturna", "bohemio nocturno", "swing", "bossa nova",
                      "contrabajo", "club nocturno de jazz", "noche de jazz", "speakeasy", "sala de conciertos",
                      "tocadiscos de jazz", "lounge"],
        "acordes": {"tobacco": 0.7, "rum": 0.6, "whiskey": 0.5, "vanilla": 0.5, "sweet": 0.4, "woody": 0.4},
        "semillas": ["tobacco leaf", "rum", "vanilla bean"]},
    "chimenea": {"tipo": "lugar",
        "sinonimos": ["chimenea", "hogar de lena", "fuego de lena", "al calor del fuego", "lena crepitando",
                      "cabana en invierno", "chalet", "manta junto al fuego", "castanas asadas", "chimenea encendida",
                      "sala con chimenea", "fuego lento", "calor de hoguera", "lena y manta", "alpes con chimenea",
                      "cabana de madera", "fire place", "fireplace", "crepitar", "al lado de la chimenea"],
        "acordes": {"woody": 0.8, "smoky": 0.6, "warm spicy": 0.5, "vanilla": 0.5, "balsamic": 0.5, "nutty": 0.4},
        "semillas": ["guaiac wood", "chestnut", "cloves", "vanilla"]},
    "domingo": {"tipo": "momento",
        "sinonimos": ["domingo", "domingo por la manana", "pereza", "flojera", "cama", "pijama", "pijamada",
                      "desayuno en la cama", "holgazan", "dia libre", "dia de descanso", "sin prisa", "lazy sunday",
                      "domingo flojo", "domingo tranquilo", "dia de flojera", "sabado por la manana",
                      "despertar tarde", "quedarse en casa", "dia en casa", "dia de pijama", "colchon", "almohada",
                      "edredon", "cobija suave"],
        "acordes": {"musky": 0.8, "powdery": 0.6, "aldehydic": 0.5, "fresh": 0.4, "soapy": 0.5, "white floral": 0.3},
        "semillas": ["musk", "aldehydes", "iris", "lily-of-the-valley"]},
    # ---- colores
    "color_azul": {"tipo": "sensacion",
        "sinonimos": ["azul", "azules", "azulado", "azulada", "celeste", "turquesa", "azul marino", "azul cielo",
                      "azul profundo", "azul electrico", "azul oceano", "mar azul", "cielo despejado azul"],
        "acordes": {"aquatic": 0.8, "marine": 0.7, "ozonic": 0.5, "fresh": 0.6},
        "semillas": ["sea notes", "water notes", "ozonic notes"]},
    "color_rojo": {"tipo": "sensacion",
        "sinonimos": ["rojo", "roja", "rojos", "rojas", "carmesi", "escarlata", "rubi", "bermellon", "granate",
                      "color vino", "borgona", "rojo pasion", "rojo intenso", "cereza roja", "labios rojos",
                      "vestido rojo", "rosa roja"],
        "acordes": {"fruity": 0.6, "rose": 0.6, "warm spicy": 0.5, "sweet": 0.4, "cherry": 0.5},
        "semillas": ["rose", "raspberry", "cherry", "red berries"]},
    "color_negro": {"tipo": "sensacion",
        "sinonimos": ["negro", "negra", "negros", "negras", "azabache", "ebano", "color negro", "todo negro",
                      "negro profundo", "oscuridad total", "traje negro", "vestido negro", "vestido negro elegante",
                      "pantera negra", "noche negra"],
        "acordes": {"oud": 0.7, "smoky": 0.6, "leather": 0.6, "tobacco": 0.4, "amber": 0.4},
        "semillas": ["agarwood (oud)", "leather", "incense"]},
    "color_blanco": {"tipo": "sensacion",
        "sinonimos": ["blanco", "blanca", "blancos", "blancas", "albo", "marfil", "perla", "nacar", "color blanco",
                      "todo blanco", "ropa blanca", "camisa blanca", "sabanas blancas", "puro blanco", "vestido blanco de lino"],
        "acordes": {"white floral": 0.8, "musky": 0.7, "powdery": 0.6, "soapy": 0.5, "lactonic": 0.4},
        "semillas": ["white musk", "jasmine", "cotton flower"]},
    "color_amarillo": {"tipo": "sensacion",
        "sinonimos": ["amarillo", "amarilla", "amarillos", "amarillas", "color amarillo", "dorado claro",
                      "sol amarillo", "girasol amarillo", "mostaza", "limon amarillo", "banana amarilla"],
        "acordes": {"yellow floral": 0.7, "citrus": 0.5, "sweet": 0.3, "tropical": 0.4},
        "semillas": ["mimosa", "lemon", "ylang-ylang"]},
    "color_dorado": {"tipo": "sensacion",
        "sinonimos": ["dorado", "dorada", "dorados", "doradas", "color oro", "brillo dorado", "oro liquido",
                      "luz dorada", "reflejos dorados", "miel dorada", "trigo dorado", "arena dorada"],
        "acordes": {"amber": 0.8, "honey": 0.6, "warm spicy": 0.4, "vanilla": 0.3, "balsamic": 0.4},
        "semillas": ["amber", "honey", "benzoin"]},
    "color_plateado": {"tipo": "sensacion",
        "sinonimos": ["plateado", "plateada", "plateados", "argento", "color plata", "brillo plateado", "luz de plata",
                      "luna plateada", "acero inoxidable", "metal pulido", "espejo plateado", "cromo", "cromado"],
        "acordes": {"metallic": 0.8, "mineral": 0.4, "aldehydic": 0.4, "ozonic": 0.3},
        "semillas": ["metallic notes", "aldehydes"]},
    # ---- texturas y materiales
    "textil": {"tipo": "sabor",
        "sinonimos": ["terciopelo", "seda", "sedoso", "sedosa", "saten", "satin", "cachemira", "cashmere", "lana",
                      "lanoso", "algodonoso de tela", "tela", "telas", "lino", "encaje", "tul", "felpa", "peluche",
                      "afelpado", "chal", "pashmina", "suave como la seda", "tacto suave", "textura suave",
                      "aterciopelada", "ropa suave", "sweater de lana", "bufanda de lana", "pijama de seda"],
        "acordes": {"powdery": 0.7, "musky": 0.7, "soft spicy": 0.3, "amber": 0.3},
        "semillas": ["cashmeran", "musk", "iris"]},
    "cristal": {"tipo": "sabor",
        "sinonimos": ["vidrio", "cristal", "cristales", "vidrioso", "espejo", "espejos", "vitral", "vitrales",
                      "copa de cristal", "ventana", "ventanas", "cristalino y frio", "cristal de agua",
                      "burbuja de cristal", "lampara de cristal", "candelabro", "botella de vidrio", "frasco de vidrio"],
        "acordes": {"mineral": 0.6, "metallic": 0.5, "aldehydic": 0.4, "ozonic": 0.4, "fresh": 0.3},
        "semillas": ["mineral notes", "aldehydes", "ozonic notes"]},
    "agua": {"tipo": "sabor",
        "sinonimos": ["agua", "aguas", "acuatico", "acuatica", "acuaticos", "acuaticas", "acuoso", "acuosa",
                      "rio", "rios", "lago", "lagos", "laguna", "arroyo", "cascada", "cascadas", "manantial",
                      "estanque", "lluvia de agua", "gota de agua", "gotas de agua", "agua cristalina", "agua limpia",
                      "agua fria", "bano de agua", "chapoteo", "chapotear", "nadar en el rio", "pozo", "fuente de agua"],
        "acordes": {"aquatic": 1, "marine": 0.5, "fresh": 0.5, "ozonic": 0.4},
        "semillas": ["water notes", "watery notes", "water lily"]},
}

# palabra -> (concepto donde estaba, concepto nuevo donde debe estar)
MOVER = {"chimenea": ("ahumado", "chimenea"), "cocina": ("panaderia", "guiso"), "cafecito": ("cafeteria", "cafe"),
         "abrazo": ("mama", None), "puro": ("tabaco", None)}

# Palabras que se reconocen pero no significan nada para el perfume (no cuentan como "no entendidas")
RELLENO = """chido chida bonito bonita lindo linda rico rica sabroso sabrosa agradable bueno buena buenisimo buenisima
padrisimo genial increible perfecto perfecta especial unico unica diferente original favorito favorita fav
gusto gustos encanta encantaria amo amar adoro quiero""".split()


def ampliar(CONCEPTOS, ruta_trad=None, ruta_omitidas=None):
    """Agrega NUEVOS y AGREGAR a CONCEPTOS respetando las reglas de seguridad."""
    base = os.path.dirname(os.path.abspath(__file__))
    ruta_trad = ruta_trad or os.path.join(base, "trad_todas.txt")
    ruta_omitidas = ruta_omitidas or os.path.join(base, "omitidas.txt")
    # frases que ya son nombres de notas
    frases_notas = set()
    if os.path.exists(ruta_trad):
        for linea in open(ruta_trad, encoding="utf-8"):
            p = linea.rstrip("\n").split("|")
            if len(p) == 3:
                frases_notas.add(_n(p[0])); frases_notas.add(_n(p[1]))
                for s in p[2].split(";"):
                    if s.strip():
                        frases_notas.add(_n(s))
    # dueño de cada frase ya existente
    dueno = {}
    for cid, c in CONCEPTOS.items():
        for s in c["sinonimos"]:
            dueno[_n(s)] = cid
    omitidas = []
    # palabras que se mueven de un concepto a otro más específico
    for palabra, (de, a) in MOVER.items():
        if de in CONCEPTOS and (a is None or a in NUEVOS or a in CONCEPTOS):
            CONCEPTOS[de]["sinonimos"] = [s for s in CONCEPTOS[de]["sinonimos"] if _n(s) != palabra]
            dueno.pop(palabra, None)

    def agregar_a(cid, palabras):
        tipo = CONCEPTOS[cid]["tipo"]
        for w in palabras:
            f = _n(w)
            if not f:
                continue
            if f in dueno and dueno[f] != cid:
                omitidas.append(f"{w!r} -> {cid}: ya es de {dueno[f]}"); continue
            if f in dueno:
                continue
            if f in frases_notas and tipo != "ingrediente":
                omitidas.append(f"{w!r} -> {cid}: es el nombre de una nota"); continue
            CONCEPTOS[cid]["sinonimos"].append(w)
            dueno[f] = cid

    # primero los conceptos nuevos (con sus palabras filtradas igual que las demás)
    pendientes = []                       # (concepto, palabras de varias palabras) para la segunda pasada
    for cid, c in NUEVOS.items():
        if cid in CONCEPTOS:
            continue
        palabras = c["sinonimos"]
        CONCEPTOS[cid] = {k: v for k, v in c.items() if k != "sinonimos"}
        CONCEPTOS[cid]["sinonimos"] = []
        pendientes.append((cid, palabras))
    for cid, palabras in AGREGAR.items():
        if cid in CONCEPTOS:
            pendientes.append((cid, palabras))
    # 1.ª pasada: palabras sueltas
    for cid, palabras in pendientes:
        agregar_a(cid, [w for w in palabras if len(_n(w).split()) == 1])
    # 2.ª pasada: frases. Una frase no puede contener una palabra que ya es de OTRO concepto
    # (si no, se "come" ese concepto: "noche de fiesta" taparía a "noche").
    duenos_palabra = {f: c for f, c in dueno.items() if " " not in f}
    for cid, palabras in pendientes:
        validas = []
        for w in palabras:
            toks = _n(w).split()
            if len(toks) < 2:
                continue
            ajenos = [t for t in toks if duenos_palabra.get(t) not in (None, cid)]
            if ajenos:
                omitidas.append(f"{w!r} -> {cid}: contiene '{ajenos[0]}', que es de {duenos_palabra[ajenos[0]]}")
                continue
            validas.append(w)
        agregar_a(cid, validas)
    try:
        with open(ruta_omitidas, "w", encoding="utf-8") as fh:
            fh.write("\n".join(omitidas))
    except OSError:
        pass
    return CONCEPTOS
