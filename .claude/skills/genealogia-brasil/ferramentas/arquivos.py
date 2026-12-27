#!/usr/bin/env python3
"""Guarda, dá nome e lista os papéis da família.

  ver      o que está na entrada, repetido, sem índice ou sem texto ao lado
  guardar  dá o nome certo, põe na pasta certa e anota no índice
  achar    mostra os papéis de uma pessoa, com as grafias antigas

Uso:
  python3 arquivos.py ver
  python3 arquivos.py guardar minha-familia/entrada/IMG_2031.jpg --ano 1871 \\
      --tipo casamento --de "Bento Jatobá" --de "Rita Curió" --lido imagem \\
      --resumo "Casamento na Vila do Ipê. Diz os pais dos dois."
  python3 arquivos.py achar "Bento Jatobá"

O nome fica ANO_tipo_de-quem.jpg. O índice é minha-familia/arquivos.csv e abre
no Excel. O script nunca apaga e nunca escreve por cima. Arquivo de fora da
pasta da família é copiado: o original fica onde estava.
"""
import argparse
import csv
import datetime
import hashlib
import os
import re
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from nomes import Leitor, limpo, palavras, partes  # noqa: E402

CASA = Path(__file__).resolve().parent.parent / "minha-familia"
COLUNAS = ["arquivo", "ano", "tipo", "pessoas", "lugar", "lido", "resumo", "link", "nome_original", "guardado_em"]
IMAGEM = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".tif", ".tiff", ".gif"}
AUDIO = {".mp3", ".m4a", ".ogg", ".opus", ".wav", ".aac"}
PASTA_DO_TIPO = {"foto": "fotos", "retrato": "fotos", "livro": "livros", "indice": "livros", "audio": "audios", "conversa": "audios"}
GUARDADAS = ("evidencias", "fotos", "livros", "audios")  # as pastas que o índice cobre
PADRAO = re.compile(r"^(c?\d{4}|sem-ano)_[a-z0-9-]+_[a-z0-9-]+(_\d+)?\.\w+$")


def apelido(texto):
    return re.sub(r"[^a-z0-9]+", "-", limpo(texto)).strip("-")


def impressao(caminho):
    h = hashlib.sha256()
    with open(caminho, "rb") as f:
        for bloco in iter(lambda: f.read(1 << 20), b""):
            h.update(bloco)
    return h.hexdigest()


def ler(casa):
    p = casa / "arquivos.csv"
    if not p.exists():
        return []
    with open(p, encoding="utf-8-sig", newline="") as f:
        return [{c: (x.get(c) or "").strip() for c in COLUNAS} for x in csv.DictReader(f, delimiter=";") if x.get("arquivo")]


def gravar(casa, linhas):
    novo = casa / "arquivos.csv.novo"
    with open(novo, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, COLUNAS, delimiter=";", lineterminator="\n")
        w.writeheader()
        w.writerows(linhas)
    os.replace(novo, casa / "arquivos.csv")


def todos(casa, pastas):
    for pasta in pastas:
        for p in sorted((casa / pasta).rglob("*")):
            if p.is_file() and not p.name.startswith("."):
                yield p


def iguais(caminhos):
    """Grupos de arquivos com o mesmo conteúdo. Só lê inteiro o que tem o mesmo tamanho."""
    por_tamanho, grupos = {}, {}
    for p in caminhos:
        por_tamanho.setdefault(p.stat().st_size, []).append(p)
    for lista in por_tamanho.values():
        if len(lista) > 1:
            for p in lista:
                grupos.setdefault(impressao(p), []).append(p)
    return [g for g in grupos.values() if len(g) > 1]


def cmd_ver(args):
    casa = Path(args.casa)
    if not casa.is_dir():
        sys.exit(f"Não achei {casa}. Crie minha-familia/ primeiro (roteiro comecar).")
    indice = {x["arquivo"]: x for x in ler(casa)}
    arquivos = list(todos(casa, GUARDADAS))
    entrada = list(todos(casa, ["entrada"]))
    soltos = [p for p in sorted(casa.iterdir()) if p.is_file() and p.suffix.lower() in IMAGEM | AUDIO | {".pdf"}]

    def nome(p):
        return p.relative_to(casa).as_posix()

    # O .txt com o mesmo nome é a transcrição, não um papel a mais
    papeis = [p for p in arquivos if not (p.suffix.lower() in (".txt", ".md") and any(q.stem == p.stem and q != p for q in arquivos if q.parent == p.parent))]
    listas = [
        ("NA ENTRADA, ESPERANDO: leia, dê nome e guarde", [nome(p) for p in entrada + soltos]),
        ("REPETIDOS: o conteúdo é igual. Pergunte antes de apagar", ["  =  ".join(nome(p) for p in g) for g in iguais(arquivos + entrada + soltos)]),
        ("FORA DO ÍNDICE: use guardar, ou acrescente a linha", [nome(p) for p in papeis if nome(p) not in indice]),
        ("NO ÍNDICE, MAS O ARQUIVO SUMIU", [n for n in indice if not (casa / n).exists()]),
        ("NOME FORA DO PADRÃO", [nome(p) for p in papeis if nome(p) in indice and not PADRAO.match(p.name) and p.parent.name != "livros"]),
        ("SEM TEXTO AO LADO: a busca de nomes não enxerga", [nome(p) for p in papeis if p.suffix.lower() in IMAGEM | AUDIO | {".pdf"} and p.parent.name != "fotos" and not p.with_suffix(".txt").exists()]),
        ("SEM NINGUÉM ANOTADO", [n for n, x in indice.items() if not x["pessoas"] and x["tipo"] not in ("livro", "indice", "índice")]),
    ]
    print(f"{len(papeis)} papéis guardados, {len(indice)} no índice.")
    for titulo, itens in listas:
        if itens:
            print(f"\n{titulo}: {len(itens)}")
            for x in itens[: args.max]:
                print(f"  {x}")
            if len(itens) > args.max:
                print(f"  e mais {len(itens) - args.max} (use --max)")
    if not any(itens for _, itens in listas):
        print("Tudo no lugar.")


def cmd_guardar(args):
    casa, origem = Path(args.casa).resolve(), Path(args.arquivo).resolve()
    if not origem.is_file():
        sys.exit(f"Não achei {args.arquivo}")
    if not re.fullmatch(r"c?\d{4}|sem-ano", args.ano):
        sys.exit("O ano tem quatro números. Não sabe ao certo? Use c1870. Não sabe? Use sem-ano.")
    fim = origem.suffix.lower()
    tipo = apelido(args.tipo)
    pasta = args.pasta or PASTA_DO_TIPO.get(tipo) or ("audios" if fim in AUDIO else "evidencias")
    if pasta not in GUARDADAS:
        sys.exit(f"A pasta precisa ser uma destas: {', '.join(GUARDADAS)}")
    destino = casa / pasta
    destino.mkdir(parents=True, exist_ok=True)
    linhas = ler(casa)

    marca = impressao(origem)
    for p in destino.iterdir():
        if p.is_file() and p != origem and p.stat().st_size == origem.stat().st_size and impressao(p) == marca:
            sys.exit(f"Este papel já está guardado: {p.relative_to(casa)}. Não mexi em nada.")

    base = f"{args.ano}_{tipo}_{apelido(args.titulo or (args.de[0] if args.de else 'sem-nome'))}"
    novo, n = destino / f"{base}{fim}", 2
    while (novo.exists() and novo != origem) or (novo != origem and novo.with_suffix(".txt").exists()):
        novo, n = destino / f"{base}_{n}{fim}", n + 1

    dentro = casa in origem.parents
    antes = origem.relative_to(casa).as_posix() if dentro else origem.name
    velha = next((x for x in linhas if x["arquivo"] == antes), None)
    texto = origem.with_suffix(".txt")
    pares = [(origem, novo)] + ([(texto, novo.with_suffix(".txt"))] if texto != origem and texto.is_file() else [])
    for de, para in pares:
        if de != para:
            shutil.move(de, para) if dentro else shutil.copy2(de, para)

    dados = dict(arquivo=novo.relative_to(casa).as_posix(), ano=args.ano, tipo=args.tipo, pessoas="|".join(args.de), lugar=args.lugar or "", lido=args.lido or "",
                 resumo=args.resumo or "", link=args.link or "", nome_original=antes, guardado_em=datetime.date.today().isoformat())
    if velha:  # já estava no índice: mantém o que não foi dito agora e o primeiro nome original
        velha.update({k: v for k, v in dados.items() if v and k not in ("nome_original", "guardado_em")})
    else:
        linhas.append(dados)
    gravar(casa, linhas)
    print(f"{'Guardei' if dentro else 'Copiei'}: {dados['arquivo']}  (era {antes})")
    if dentro and antes != dados["arquivo"]:
        citam = [p.relative_to(casa).as_posix() for p in sorted(casa.rglob("*")) if p.suffix.lower() in (".md", ".json") and origem.name in p.read_text("utf-8", errors="replace")]
        if citam:
            print("O nome antigo está citado em: " + ", ".join(citam) + ". Troque lá.")
    if len(pares) > 1:
        print("O texto que estava ao lado foi junto.")
    elif fim in IMAGEM | AUDIO | {".pdf"} and pasta != "fotos":
        print(f"Falta o texto. Transcreva em {novo.with_suffix('.txt').relative_to(casa)}, para a busca de nomes enxergar.")


def cmd_achar(args):
    casa = Path(args.casa)
    linhas, alvo = ler(casa), palavras(args.nome)
    if not alvo:
        sys.exit("Diga um nome.")
    achou = 0
    for x in sorted(linhas, key=lambda x: re.sub(r"\D", "", x["ano"]) or "9999"):
        for nome in partes(x["pessoas"]) + [x["resumo"]]:
            p = palavras(nome) if nome != x["resumo"] else [w for w in re.findall(r"\w+", limpo(nome))]
            leitor = Leitor(set(p))
            if all(leitor.formas(w, prenome=i == 0) for i, w in enumerate(alvo)):
                achou += 1
                print(f"{x['ano']}  {x['tipo']}: {x['resumo'] or 'sem resumo'}\n      {x['arquivo']}" + (f"  lido: {x['lido']}" if x["lido"] else "") + (f"\n      {x['link']}" if x["link"] else ""))
                break
    print(f"\n{achou} papel(is) de {args.nome}." if achou else f"Nenhum papel de {args.nome} no índice. Procure também nos textos: nomes.py texto minha-familia --so \"{args.nome}\"")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    comum = argparse.ArgumentParser(add_help=False)
    comum.add_argument("--casa", default=str(CASA), help="a pasta da família (padrão: minha-familia)")
    sub = ap.add_subparsers(dest="comando", required=True)

    s = sub.add_parser("ver", parents=[comum], help="o que falta arrumar")
    s.add_argument("--max", type=int, default=20)
    s.set_defaults(func=cmd_ver)

    s = sub.add_parser("guardar", parents=[comum], help="dá nome, põe na pasta e anota no índice")
    s.add_argument("arquivo")
    s.add_argument("--ano", required=True, help="1871, c1870 (mais ou menos) ou sem-ano")
    s.add_argument("--tipo", required=True, help="batismo, casamento, obito, certidao, inventario, escritura, jornal, foto, livro...")
    s.add_argument("--de", action="append", default=[], help="quem aparece; repita para cada pessoa. A primeira dá nome ao arquivo")
    s.add_argument("--titulo", help="usa isto no nome do arquivo em vez da pessoa")
    s.add_argument("--lugar")
    s.add_argument("--lido", choices=["imagem", "transcrição", "índice", "livro", "não lido"])
    s.add_argument("--resumo", help="uma frase: o que o papel diz")
    s.add_argument("--link")
    s.add_argument("--pasta", choices=GUARDADAS)
    s.set_defaults(func=cmd_guardar)

    s = sub.add_parser("achar", parents=[comum], help="os papéis de uma pessoa")
    s.add_argument("nome")
    s.set_defaults(func=cmd_achar)

    args = ap.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
