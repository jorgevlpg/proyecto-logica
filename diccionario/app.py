"""
app.py — Nariz digital: recomienda perfumes a partir de lo que describes (sin IA y sin API).

    python app.py                              # modo conversación
    python app.py "playa, sexy y atardecer"    # una sola consulta
    python app.py --votos 100 --n 8 "bosque después de la lluvia"

Antes de la primera vez: python preparar_base.py ../perfumes-fragrantica-con-notas-por-marca.csv sinonimos.csv
"""
import argparse, os, sys

from recomendador import Recomendador, MIN_VOTOS


def main():
    ap = argparse.ArgumentParser(description="Nariz digital")
    ap.add_argument("texto", nargs="*", help="lo que buscas (si se omite, entra en modo conversación)")
    ap.add_argument("--votos", type=int, default=MIN_VOTOS, help=f"mínimo de votos de los perfumes (por defecto {MIN_VOTOS})")
    ap.add_argument("--n", type=int, default=5, help="cuántos perfumes mostrar (el primero es la recomendación)")
    args = ap.parse_args()

    if not os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "perfumes.db")):
        print("Falta perfumes.db. Créala con:\n  python preparar_base.py ../perfumes-fragrantica-con-notas-por-marca.csv sinonimos.csv")
        sys.exit(1)
    rec = Recomendador(min_votos=args.votos)
    if args.texto:
        print(rec.formatear(rec.recomendar(" ".join(args.texto), n=args.n), alternativas=args.n - 1))
        return
    print("NARIZ DIGITAL — cuéntame qué quieres que huela (un lugar, un recuerdo, una sensación, un ingrediente).")
    print("Ejemplos: 'playa, sexy, piña y atardecer' · 'chimenea en invierno, sin dulce' · 'jardín de mi abuela'")
    print("Escribe 'salir' para terminar.\n")
    while True:
        try:
            texto = input("¿Qué buscas? > ").strip()
        except (EOFError, KeyboardInterrupt):
            print(); break
        if texto.lower() in ("salir", "exit", "quit", ""):
            if texto == "":
                continue
            break
        print()
        print(rec.formatear(rec.recomendar(texto, n=args.n), alternativas=args.n - 1))
        print("\n" + "-" * 70 + "\n")


if __name__ == "__main__":
    main()
