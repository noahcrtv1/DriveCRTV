#!/usr/bin/env python3
"""Procura vários sobrenomes de uma vez em livros e índices já em texto.

Ignora acento e maiúscula, junta letra separada ("M A R I A"), junta palavra
partida no fim da linha e mostra a página do PDF e o trecho.

Uso:
  python3 buscar_texto.py livro.txt Jatobá "Bento Curió"
  python3 buscar_texto.py livros/*.txt --lista sobrenomes.txt --grafias
  python3 buscar_texto.py livro.txt --regex 'curi[oó].{0,40}jatob'

O texto vem de pdf_texto.py, que separa as páginas. Achou? Abra a imagem da
página antes de usar: a leitura automática troca letra e data.
"""
import argparse
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from grafias import expressao  # noqa: E402


def limpar(texto):
    texto = re.sub(r"(\w)-\s*\n\s*(\w)", r"\1\2", texto)  # palavra partida
    # letras separadas por um espaço só; dois espaços continuam separando palavras
    texto = re.sub(r"(?<!\w)(?:\w ){3,}\w(?!\w)", lambda m: m.group().replace(" ", ""), texto)
    texto = "".join(c for c in unicodedata.normalize("NFD", texto) if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", texto).lower()


def paginas(texto):
    """Páginas separadas por \\f, ou por linhas "=== p12"."""
    if re.search(r"(?m)^=== p\d+$", texto):
        partes = re.split(r"(?m)^=== p(\d+)\n", texto)
        return [(int(n), t) for n, t in zip(partes[1::2], partes[2::2])]
    return list(enumerate(texto.split("\f"), 1))


def procurar(texto, padroes, antes=80, depois=130):
    """Devolve {termo: [(página, trecho)]}."""
    achados = {termo: [] for termo in padroes}
    for numero, corpo in paginas(texto):
        corpo = limpar(corpo)
        for termo, padrao in padroes.items():
            for m in padrao.finditer(corpo):
                achados[termo].append((numero, corpo[max(0, m.start() - antes): m.end() + depois]))
    return achados


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("arquivos_e_nomes", nargs="+", help="arquivos .txt e nomes a procurar")
    ap.add_argument("--lista", help="arquivo com um nome por linha")
    ap.add_argument("--grafias", action="store_true", help="aceita as grafias antigas de cada nome")
    ap.add_argument("--regex", action="append", default=[], help="expressão regular, sem acento")
    ap.add_argument("--max", type=int, default=8, help="trechos por nome e arquivo (padrão: 8)")
    args = ap.parse_args()

    arquivos = [a for a in args.arquivos_e_nomes if a.lower().endswith(".txt")]
    nomes = [a for a in args.arquivos_e_nomes if a not in arquivos]
    if args.lista:
        arquivos = [a for a in arquivos if a != args.lista]
        nomes += [x.strip() for x in open(args.lista, encoding="utf-8") if x.strip() and not x.startswith("#")]
    if not arquivos or not (nomes or args.regex):
        ap.error("diga ao menos um arquivo .txt e um nome")

    padroes = {}
    for nome in nomes:
        palavras = [expressao(p) if args.grafias else re.escape(limpar(p)) for p in nome.split()]
        padroes[nome] = re.compile(r"(?<!\w)" + r"\s+(?:d[aeo]s?\s+)?".join(palavras) + r"(?!\w)")
    for r in args.regex:
        padroes[r] = re.compile(limpar(r) if not re.search(r"\\", r) else r, re.I)

    for arquivo in arquivos:
        texto = open(arquivo, encoding="utf-8", errors="replace").read()
        letras = len(re.sub(r"\s", "", texto))
        print(f"\n=== {arquivo}: {len(paginas(texto))} páginas, {letras} letras")
        if letras < 50 * len(paginas(texto)):
            print("  AVISO: quase sem texto. É foto? Rode pdf_texto.py com --ocr. Zero aqui não diz nada.")
        for termo, lista in procurar(texto, padroes).items():
            print(f"  {termo}: {len(lista)}")
            for numero, trecho in lista[: args.max]:
                print(f"    p. {numero}: ...{trecho}...")
            if len(lista) > args.max:
                print(f"    e mais {len(lista) - args.max} (use --max)")


if __name__ == "__main__":
    main()
