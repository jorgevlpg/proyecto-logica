"""pruebas.py — Ejemplos que muestran cómo el resultado se vuelve más específico."""
from nariz_diccionario import Interprete, mostrar

nariz = Interprete("diccionario.json")
EJEMPLOS = [
    "dulce",
    "dulce y de playa",
    "algo dulce, de playa al atardecer y muy sexy",
    "fresco pero sin cítricos",
    "huele a tierra mojada después de la lluvia en la montaña",
    "el jardín de mi abuelita",
    "algo seductor para la noche, no muy dulce",
    "un perfume elegante para la oficina, nada de flores ni dulces",
    "quiero oler como una cafetería en invierno con un toque de canela",
    "para hombre, amaderado y fresco",
    "vainilla con coco",
    "un toque de vainilla pero sobre todo cítrico",
    "huele a flor de loto y té verde",
    "quiero oud con azafrán y rosa de damasco",
    "pitaya, maracuyá y un toque de coco",
    "una toronja con nuez moscada, sin vetiver",
    "té verde con mandarina",
    "tonka y tabaco",
]
for t in EJEMPLOS:
    mostrar(nariz.interpretar(t))
