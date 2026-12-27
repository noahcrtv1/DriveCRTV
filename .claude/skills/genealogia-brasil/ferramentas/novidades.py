#!/usr/bin/env python3
"""Confere o que você descobriu antes de mandar para o repositório.

Lê minha-familia/PARA-O-REPOSITORIO.md, uma ficha por novidade, e diz:

  - quais ainda não foram mandadas;
  - o que falta preencher;
  - o que já está no repositório (mesmo endereço ou mesmo título);
  - se escapou dado de família: nome da sua lista, código, link ou documento.

  ver       mostra as fichas (é o padrão)
  texto     procura nome da família e dado pessoal em outros arquivos,
            como os que você mudou para o pull request
  mandada   marca uma ficha como mandada, com o link do pull request

Uso:
  python3 ferramentas/novidades.py
  python3 ferramentas/novidades.py texto fontes/lista.md metodos/01-caminhos.md
  python3 ferramentas/novidades.py mandada "Livros da filarmônica" --link https://...

Não manda nada para lugar nenhum. Quem manda é o Claude, com o seu sim (roteiro contribuir).
"""
import argparse
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import nomes  # noqa: E402
from confere import dados_pessoais  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
FICHAS = RAIZ / "minha-familia" / "PARA-O-REPOSITORIO.md"
ONDE = ("fontes", "metodos", ".claude/skills")
CAMPOS = {
    "método": ["Para que serve", "Como fazer", "Exemplo", "Testei", "Quando engana", "Dia"],
    "": ["Endereço", "O que tem", "Para que serve", "Como usar", "Testei", "Dia"],
}


def fichas(texto):
    """[(título, {campo: valor}, texto da ficha)], sem os exemplos."""
    saida = []
    for bloco in re.split(r"(?m)^## +", texto)[1:]:
        titulo, _, corpo = bloco.partition("\n")
        if titulo.lower().startswith("exemplo"):
            continue
        campos = {}
        for m in re.finditer(r"(?ms)^- ([^:\n]+):(.*?)(?=^- [^:\n]+:|\Z)", corpo):
            campos[m.group(1).split(",")[0].strip().lower()] = m.group(2).strip()
        saida.append((titulo.strip(), campos, bloco))
    return saida


def situacao(campos):
    s = campos.get("situação", "").lower()
    return "mandada" if s.startswith("mandada") else "não vai" if s.startswith("não") else "nova"


def faltam(campos):
    tipo = "método" if nomes.sem_acento(campos.get("tipo", "")).lower().startswith("metodo") else ""
    return [c for c in CAMPOS[tipo] if not campos.get(c.split(",")[0].lower())]


def enderecos(texto):
    """Endereços sem http, www, barra final e pontuação."""
    achados = re.findall(r"https?://[^\s)>\]\"'`|]+", texto)
    return {re.sub(r"^https?://(www\.)?", "", a).rstrip("/.,;") for a in achados}


def chave(texto):
    """Só as palavras, sem acento, em minúscula."""
    return " ".join(re.findall(r"[a-z0-9]+", nomes.sem_acento(texto).lower()))


def ja_existe(titulo, bloco, repositorio):
    """Arquivos do repositório que já têm o mesmo endereço ou o mesmo título."""
    meus = {e for e in enderecos(bloco) if "/" in e}
    nome = chave(titulo)
    for arquivo, texto in repositorio.items():
        iguais = meus & enderecos(texto)
        if iguais:
            yield f"{arquivo} (endereço {sorted(iguais)[0]})"
        elif len(nome.split()) >= 2 and f" {nome} " in f" {chave(texto)} ":
            yield f"{arquivo} (mesmo título)"


def pares_da_lista(lista):
    """{(nome, sobrenome): pessoa} para cada forma de cada nome da lista."""
    pares = {}
    for pessoa in lista:
        for forma in [pessoa["nome"], *nomes.partes(pessoa["outras_formas"])]:
            p = nomes.palavras(forma)
            for par in [(p[0], x) for x in p[1:]] + [tuple(p[-2:])] * (len(p) > 1):
                pares.setdefault(par, pessoa["nome"])
    return pares


def nomes_da_familia(texto, pares):
    """Quem da lista aparece com nome e sobrenome, ou com os dois últimos sobrenomes."""
    p = [x for x in chave(texto).split() if x not in nomes.PARTICULAS]
    return [pares[par] for par in zip(p, p[1:]) if par in pares]


def alertas(texto, pares):
    avisos = [f"parece {t}" for linha in texto.split("\n") for t in dados_pessoais(linha)]
    avisos += [f"pode ser da sua família: {n}" for n in nomes_da_familia(texto, pares)]
    return list(dict.fromkeys(avisos))


def repositorio(raiz=RAIZ):
    return {p.relative_to(raiz).as_posix(): p.read_text("utf-8") for d in ONDE for p in sorted((raiz / d).rglob("*.md"))}


def cmd_ver(args, pares):
    if not args.fichas.exists():
        print(f"Ainda não há {args.fichas.name}. Copie de modelos/ para minha-familia/.")
        return 0
    todas = fichas(args.fichas.read_text("utf-8"))
    novas = [f for f in todas if situacao(f[1]) == "nova"]
    if not novas:
        print(f"Nada novo para mandar ({len(todas)} fichas no total)")
        return 0
    repo, parar = repositorio(args.raiz), 0
    for titulo, campos, bloco in novas:
        print(f"\n{titulo}  [{campos.get('tipo') or 'sem tipo'}]")
        avisos = alertas(bloco, pares)
        parar += bool(avisos)
        for a in avisos:
            print(f"  OLHE ANTES: {a}")
        for a in ja_existe(titulo, bloco, repo):
            print(f"  já está em {a}: complete a linha, não repita")
        if faltam(campos):
            print(f"  falta: {', '.join(faltam(campos))}")
        if not avisos and not faltam(campos):
            print("  pronta")
    print(f"\n{len(novas)} para mandar" + (f", {parar} para olhar antes" if parar else ""))
    return 1 if parar else 0


def cmd_texto(args, pares):
    ruim = 0
    for caminho in args.arquivos:
        for i, linha in enumerate(Path(caminho).read_text("utf-8").split("\n"), 1):
            for a in alertas(linha, pares):
                print(f"{caminho}:{i}: {a}")
                ruim += 1
    print(f"\n{ruim} para olhar" if ruim else "Nenhum nome da sua lista nem dado pessoal")
    return 1 if ruim else 0


def cmd_mandada(args):
    texto = args.fichas.read_text("utf-8")
    alvo = [t for t, _, _ in fichas(texto) if chave(t) == chave(args.titulo)]
    if len(alvo) != 1:
        print(f"Achei {len(alvo)} fichas com esse título")
        return 1
    partes = re.split(r"(?m)^(?=## )", texto)
    for i, p in enumerate(partes):
        if p.startswith("## ") and p[3:].partition("\n")[0].strip() == alvo[0]:
            linha = f"- Situação: mandada, {args.link}"
            if re.search(r"(?m)^- Situação:.*$", p):
                p = re.sub(r"(?m)^- Situação:.*$", lambda _: linha, p, count=1)
            else:
                p = p.rstrip("\n") + f"\n{linha}\n\n"
            partes[i] = p
    args.fichas.write_text("".join(partes), "utf-8")
    print(f"Marcada como mandada: {alvo[0]}")
    return 0


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--fichas", type=Path, default=FICHAS)
    p.add_argument("--lista", type=Path, default=nomes.LISTA)
    p.add_argument("--raiz", type=Path, default=RAIZ, help=argparse.SUPPRESS)
    s = p.add_subparsers(dest="cmd")
    s.add_parser("ver")
    t = s.add_parser("texto")
    t.add_argument("arquivos", nargs="+")
    m = s.add_parser("mandada")
    m.add_argument("titulo")
    m.add_argument("--link", required=True)
    args = p.parse_args()
    if args.cmd == "mandada":
        sys.exit(cmd_mandada(args))
    lista = nomes.ler(args.lista) if args.lista.exists() else []
    if not lista:
        print("Aviso: sem minha-familia/nomes.csv, não consigo procurar os nomes da sua família. Monte a lista antes (roteiro nomes).")
    pares = pares_da_lista(lista)
    sys.exit(cmd_texto(args, pares) if args.cmd == "texto" else cmd_ver(args, pares))


if __name__ == "__main__":
    main()
