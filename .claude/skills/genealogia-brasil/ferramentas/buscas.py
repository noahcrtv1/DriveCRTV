#!/usr/bin/env python3
"""O diário de buscas: o que já foi procurado, onde, e até que página.

  ver       antes de abrir um livro, diz se alguém já passou por ele
  anotar    depois de procurar, guarda uma linha
  faltando  lista o que ficou pela metade e os zeros sem teste

Uso:
  python3 buscas.py ver "Vila do Ipê" --anos 1880-1885
  python3 buscas.py ver 4700000
  python3 buscas.py anotar --onde "FamilySearch, filme 004700000" --lugar "Vila do Ipê" \\
      --anos 1880-1885 --procurei "Bento Jatobá" --como imagem \\
      --li "imagens 1 a 30" --falta "31 a 50" --resultado "não achei"
  python3 buscas.py faltando

Leu o resto depois? Anote de novo com o mesmo livro, nome, anos e modo, sem
--falta. A linha nova fecha a velha.

O diário é minha-familia/buscas.csv e abre no Excel. Cada busca é uma linha
nova no fim, então vários agentes podem anotar ao mesmo tempo. O "ver" aceita
grafia antiga (Mogi e Moji) e número com ou sem zeros na frente.
"""
import argparse
import csv
import datetime
import io
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from nomes import GRUPO, PARTICULAS, limpo  # noqa: E402

DIARIO = Path(__file__).resolve().parent.parent / "minha-familia" / "buscas.csv"
COLUNAS = ["dia", "onde", "lugar", "anos", "procurei", "como", "li", "falta", "teste", "resultado", "link", "quem"]
COMO = ("imagem", "transcrição", "busca", "índice", "livro")
ZERO = re.compile(r"(nada|zero|0+(?!\d)|nao (ha|achei|achou|achado|encontr|aparece|consta|tem)|nenhum|ninguem|sem resultado)")
FALHA = re.compile(r"\b(erro|falh|nao abri|nao carreg|fora do ar|nao pesquisad)")
SOLTAS = PARTICULAS | {"n", "s", "nossa", "senhora"}  # "N. S. do Monte" e "Nossa Senhora do Monte"
SOM = [(r"ph", "f"), (r"th", "t"), (r"ch", "x"), (r"qu(?=[eiy])", "k"), (r"c(?=[eiy])|ss|z", "s"), (r"g(?=[eiy])", "j"), (r"[cq]", "k"), (r"h", ""),
       (r"[ye]", "i"), (r"u", "o"), (r"w", "v"), (r"(ao|am|an)$", "an"), (r"(.)\1+", r"\1")]


def abrir(caminho):
    """Texto, separador e formato das letras. O Excel e o Numbers às vezes trocam os dois ao salvar."""
    dados = caminho.read_bytes()
    try:
        texto, formato = dados.decode("utf-8-sig"), "utf-8"
    except UnicodeDecodeError:
        texto, formato = dados.decode("cp1252", errors="replace"), "cp1252"
    cabecalho = texto.split("\n", 1)[0].replace('"', "").strip()
    for sinal in ";,\t":
        if {"onde", "procurei", "resultado"} <= set(cabecalho.split(sinal)):
            return texto, sinal, formato, cabecalho.split(sinal)
    sys.exit(f"Não entendi o cabeçalho de {caminho}. A primeira linha precisa ser: {';'.join(COLUNAS)}")


def ler(caminho):
    if not caminho.exists():
        return []
    texto, sinal, _, _ = abrir(caminho)
    return [{c: (x.get(c) or "").strip() for c in COLUNAS} for x in csv.DictReader(io.StringIO(texto, newline=""), delimiter=sinal) if x.get("onde")]


def em_texto(valores, sinal=";"):
    s = io.StringIO()
    # O espaço na frente impede a planilha de ler "+Bento" como conta
    csv.writer(s, delimiter=sinal, lineterminator="\n").writerow([" " + v if v[:1] in tuple("=+-@") else v for v in valores])
    return s.getvalue()


def acrescentar(caminho, linha):
    try:
        with open(caminho, "x", encoding="utf-8-sig", newline="") as f:
            f.write(em_texto(COLUNAS))
    except FileExistsError:
        pass
    texto, sinal, formato, colunas = abrir(caminho)
    comeco = "" if texto.endswith("\n") else "\n"
    with open(caminho, "a", encoding=formato, errors="replace", newline="") as f:
        f.write(comeco + em_texto([linha.get(c, "") for c in colunas], sinal))


def pedacos(texto):
    p = re.findall(r"[a-z0-9]+\*?", limpo(texto))
    return [x for x in p if x not in SOLTAS] or p


def som(palavra, familia=True):
    """Como a palavra soa. Prenome vira o grupo dele: Manoel, Manuel e Mel são um só."""
    if palavra.isdigit():
        return palavra.lstrip("0") or "0"
    if familia and palavra in GRUPO:
        return f"={GRUPO[palavra]}"
    for padrao, troca in SOM:
        palavra = re.sub(padrao, troca, palavra)
    return palavra


def bate(pedido, palavra):
    if "*" not in pedido + palavra:
        return som(pedido) == som(palavra)
    # "Virg*": o som do g e do c no fim depende da letra que falta, então ele sai da conta
    a, b = (som(x.rstrip("*cg") if "*" in x else x, familia=False) for x in (pedido, palavra))
    return min(len(a), len(b)) > 2 and (a.startswith(b) if palavra.endswith("*") else b.startswith(a))


def periodo(texto):
    anos = [int(a) for a in re.findall(r"(?<!\d)(?:1[4-9]|20)\d\d(?!\d)", texto or "")]
    return (min(anos), max(anos)) if anos else None


def cruza(a, b):
    a, b = periodo(a), periodo(b)
    return not a or not b or (a[0] <= b[1] and b[0] <= a[1])


def sem_teste(x):
    return bool(ZERO.match(limpo(x["resultado"]))) and limpo(x["como"]) in ("busca", "indice", "transcricao") and not x["teste"]


def falhou(x):
    return bool(FALHA.search(limpo(x["resultado"] + " " + x["falta"])))


def chave(x):
    """Mesmo livro, mesmo nome, mesmos anos, mesmo modo: a linha mais nova vale."""
    onde = [p for p in pedacos(x["onde"]) if p.isdigit() and len(p) > 4] or pedacos(x["onde"])
    return tuple(tuple(sorted(map(som, p))) for p in (onde, pedacos(x["procurei"]))) + (periodo(x["anos"]), limpo(x["como"]))


def ultimas(linhas):
    return list({chave(x): x for x in linhas}.values())


def mostrar(x):
    print(f"{x['dia']}  {x['onde']}" + "".join(f" | {x[c]}" for c in ("lugar", "anos") if x[c]))
    print(f"    procurou {x['procurei']}, por {x['como']}: {x['resultado']}")
    for rotulo, c in (("leu", "li"), ("FALTA", "falta"), ("teste", "teste"), ("link", "link"), ("quem", "quem")):
        if x[c]:
            print(f"    {rotulo}: {x[c]}")
    if sem_teste(x):
        print("    ZERO SEM TESTE: busque ali um nome que você sabe que existe")


def cmd_ver(args):
    if args.anos and not periodo(args.anos):
        sys.exit("Escreva os anos com quatro números, como 1880-1885.")
    pedido = pedacos(args.texto)
    achadas = []
    for x in ler(args.diario):
        dela = pedacos(" ".join(v for c, v in x.items() if c not in ("dia", "link")))
        if all(any(bate(p, q) for q in dela) for p in pedido) and cruza(x["anos"], args.anos):
            achadas.append(x)
    if not achadas:
        print("Ninguém anotou busca assim. Tente também só o lugar, ou só o número do filme.")
    for x in achadas:
        mostrar(x)


def cmd_anotar(args):
    linha = {c: " ".join((getattr(args, c, "") or "").split()) for c in COLUNAS}
    linha["dia"] = linha["dia"] or datetime.date.today().isoformat()
    if linha["como"] in ("imagem", "livro") and not linha["li"] and not falhou(linha):
        sys.exit("Diga até onde leu, com --li (por exemplo: \"imagens 1 a 30\"). Aberto não é lido.")
    if linha["anos"] and not periodo(linha["anos"]):
        sys.exit("Escreva os anos com quatro números, como 1880-1885.")
    antes = [x for x in ultimas(ler(args.diario)) if chave(x) == chave(linha) and (x["falta"] or sem_teste(x) or falhou(x))]
    acrescentar(args.diario, linha)
    print("Anotado.")
    if antes and not linha["falta"] and not sem_teste(linha) and not falhou(linha):
        print(f"Fechou a anotação de {antes[0]['dia']} que estava pela metade.")
    if sem_teste(linha):
        print("Zero sem teste. Busque, no mesmo livro ou filme, um nome que você sabe que existe e anote com --teste.")


def cmd_faltando(args):
    abertas = ultimas(ler(args.diario))
    listas = [("O SITE FALHOU: REFAZER", [x for x in abertas if falhou(x)])]
    listas.append(("FICOU PELA METADE", [x for x in abertas if x["falta"] and not falhou(x)]))
    listas.append(("ZERO SEM TESTE", [x for x in abertas if sem_teste(x) and not x["falta"] and not falhou(x)]))
    for titulo, lista in listas:
        if lista:
            print(f"{titulo}: {len(lista)}")
            for x in lista:
                mostrar(x)
    if not any(lista for _, lista in listas):
        print("Nada pela metade.")


def modo(texto):
    return next((c for c in COMO if limpo(c) == limpo(texto)), texto)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--diario", type=Path, default=DIARIO, help=argparse.SUPPRESS)
    s = p.add_subparsers(dest="acao", required=True)
    v = s.add_parser("ver", help="alguém já procurou aqui?")
    v.add_argument("texto", help="lugar, filme, livro ou nome")
    v.add_argument("--anos", default="")
    v.set_defaults(faz=cmd_ver)
    a = s.add_parser("anotar", help="guarda uma busca")
    a.add_argument("--onde", required=True, help="site e número do filme, livro ou jornal")
    a.add_argument("--procurei", required=True, help="nomes e grafias")
    a.add_argument("--como", required=True, type=modo, choices=COMO)
    a.add_argument("--resultado", required=True)
    for c, h in (("lugar", ""), ("anos", "1880-1885"), ("li", "o que foi lido"), ("falta", "o que ficou sem ler"), ("teste", "nome que existe no mesmo livro e a busca achou"), ("link", ""), ("quem", "que time"), ("dia", "só para busca antiga: 2026-12-24")):
        a.add_argument("--" + c, default="", help=h)
    a.set_defaults(faz=cmd_anotar)
    f = s.add_parser("faltando", help="o que ficou pela metade")
    f.set_defaults(faz=cmd_faltando)
    pedido = []
    for x in sys.argv[1:]:  # "-Bento" é nome a excluir da busca, não opção
        if pedido and re.fullmatch(r"--\w+", pedido[-1]) and re.match(r"-[^-]", x):
            pedido[-1] += "=" + x
        else:
            pedido.append(x)
    args = p.parse_args(pedido)
    if not args.diario.parent.is_dir():
        sys.exit(f"Não achei {args.diario.parent}. Crie minha-familia/ primeiro (roteiro comecar).")
    args.faz(args)


if __name__ == "__main__":
    main()
