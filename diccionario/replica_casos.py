"""
replica_casos.py — Prueba del recomendador con la línea Replica de Maison Margiela (perfumes inspirados en recuerdos).

Cada caso: (nombre del perfume en la base, descripción que escribiría un usuario).
Las descripciones se escribieron a partir del NOMBRE del perfume (el recuerdo), sin mirar sus notas,
salvo los 4 primeros (DEV), que se vieron al diseñar el recomendador.
DEV se usa para ajustar el puntaje; TEST se mide una sola vez al final.
"""
MARCA = "Maison Martin Margiela"

DEV = [
    ("By the Fireplace", "una cabaña en invierno con chimenea, castañas y madera quemada"),
    ("Jazz Club", "un bar de jazz de noche con tabaco, ron y música en vivo"),
    ("Lazy Sunday Morning", "un domingo por la mañana en la cama con sábanas limpias recién lavadas"),
    ("Beach Walk", "una caminata por la playa en un día soleado con bronceador y coco"),
    ("Coffee Break", "una pausa para el café en una cafetería, con café recién hecho"),
    ("Bubble Bath", "un baño de burbujas relajante, limpio y suave"),
    ("Sailing Day", "navegando en un velero con aire de mar y brisa fresca"),
    ("Autumn Vibes", "una tarde de otoño con hojas secas, castañas y especias"),
    ("When the Rain Stops", "después de la lluvia, con olor a tierra mojada y verde"),
    ("Under The Lemon Tree", "sentado bajo un limonero en el jardín, fresco y cítrico"),
    ("Whispers in the Library", "una biblioteca antigua con libros viejos, madera y papel"),
    ("Matcha Meditation", "una ceremonia de té matcha y meditación, verde y relajante"),
]

TEST = [
    ("On A Date", "una primera cita romántica, elegante, con un toque de flores"),
    ("From the Garden", "un jardín de hierbas aromáticas, verde y fresco, recién cortado"),
    ("Springtime in a Park", "un parque en primavera con flores y pasto recién cortado"),
    ("Never-ending Summer", "un verano sin fin, tropical, con coco y sol"),
    ("Flower Market", "un mercado de flores, floral y fresco"),
    ("Lipstick On", "un lápiz labial y polvo de maquillaje, polvoso y floral"),
    ("At The Barber's", "una barbería clásica, con lavanda y madera"),
    ("Soul Of The Forest", "un bosque encantado con musgo, pino y madera"),
    ("Tea Escape", "una casa de té en el desierto con especias y té negro"),
    ("Dancing On The Moon", "bailar de noche bajo la luna y las estrellas"),
    ("Across Sands", "un viaje por el desierto con arena, oud y especias"),
    ("Funfair Evening", "una feria por la noche con algodón de azúcar y dulces"),
    ("Music Festival", "un festival de música al aire libre, fiesta y energía"),
    ("Promenade In The Gardens", "un paseo por un jardín de rosas en primavera"),
    ("Under the Stars", "una noche estrellada de campamento con fogata"),
    ("Chasing Sunsets", "perseguir el atardecer en la playa, cálido y dorado"),
    ("Up At Dawn", "despertar al amanecer, fresco y limpio, con aire de montaña"),
    ("Afternoon Delight", "una tarde dulce con pan, pastel y vainilla"),
]
