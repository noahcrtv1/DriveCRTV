#!/usr/bin/env python3
"""Confere o repositório antes de publicar: dado pessoal, links e roteiros.

  1. Dado pessoal: CPF, telefone, e-mail, matrícula de certidão, código de ficha
     ou de registro do FamilySearch, foto, PDF, áudio e GEDCOM.
  2. Links internos quebrados nos textos.
  3. Roteiros do Claude com nome e descrição.

Só avisa, não apaga nada. Uso: python3 ferramentas/confere.py
O script não conhece os nomes da sua família: leia o que vai publicar.
"""
import re
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
TEXTO = {".md", ".py", ".js", ".mjs", ".json", ".yml", ".yaml", ".html", ".css", ".txt", ".swift", ".tsv", ".csv", ""}
IMAGEM_OK = ("docs/",)  # só capturas da família inventada
# Desenho do mapa: letras e números que parecem código de ficha.
SEM_CODIGO = ("ferramentas/arvore/js/1a-geo.js",)
EMAIL_OK = re.compile(r"@(users\.noreply\.github\.com|anthropic\.com|exemplo\.com|[\w.-]+\.gov\.br)$", re.I)


def arquivos(raiz):
    r = subprocess.run(["git", "-C", str(raiz), "ls-files", "-co", "--exclude-standard", "-z"], capture_output=True)
    if r.returncode == 0 and r.stdout:
        nomes = [n for n in r.stdout.decode("utf-8").split("\0") if n]
    else:
        nomes = [str(p.relative_to(raiz)) for p in raiz.rglob("*") if p.is_file()]
    return sorted(
        n for n in nomes
        if (raiz / n).is_file() and not n.startswith((".git/", "minha-familia/")) and "__pycache__" not in n
    )


def cpf_valido(numero):
    d = [int(c) for c in re.sub(r"\D", "", numero)]
    if len(d) != 11 or len(set(d)) == 1:
        return False
    for n in (9, 10):
        resto = sum(d[i] * (n + 1 - i) for i in range(n)) * 10 % 11 % 10
        if resto != d[n]:
            return False
    return True


def dados_pessoais(linha, codigo=True):
    """Lista o que parece dado pessoal em uma linha."""
    fora = []
    for m in re.finditer(r"(?<![\d.])\d{3}\.?\d{3}\.?\d{3}-?\d{2}(?![\d.])", linha):
        if cpf_valido(m.group()):
            fora.append("CPF")
    if re.search(r"(?<!\d)\(?\d{2}\)?\s?9?\d{4}-\d{4}(?!\d)", linha):
        fora.append("telefone")
    for m in re.finditer(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", linha):
        if not EMAIL_OK.search(m.group()):
            fora.append("e-mail")
    for m in re.finditer(r"(?<!\d)\d{6}[ .]?\d{2}[ .]?55[ .]?\d{4}[ .]?[1-7][ .]?\d{5}[ .]?\d{3}[ .]?\d{7}[ .]?\d{2}(?!\d)", linha):
        if not m.group().startswith("000000"):
            fora.append("matrícula de certidão")
    if codigo:
        if re.search(r"ark:/61903/[13]:1:\w", linha):
            fora.append("link de registro do FamilySearch")
        for m in re.finditer(r"(?<![\w-])[A-Z0-9]{4}-[A-Z0-9]{3,4}(?![\w-])", linha):
            if re.search(r"\d", m.group()) and re.search(r"[A-Z]", m.group()):
                fora.append("código de ficha do FamilySearch")
    return fora


def links_quebrados(nome, texto, raiz):
    sem_codigo = re.sub(r"```.*?```", "", texto, flags=re.S)
    for alvo in re.findall(r"\]\(([^)\s]+)\)", sem_codigo):
        if re.match(r"[a-z]+:|#", alvo) or alvo == "endereço":
            continue
        if not ((raiz / nome).parent / alvo.split("#")[0]).exists():
            yield alvo


def conferir(raiz=RAIZ):
    problemas = []
    for nome in arquivos(raiz):
        p = raiz / nome
        if p.suffix.lower() not in TEXTO:
            if not nome.startswith(IMAGEM_OK):
                problemas.append(f"{nome}: arquivo que não é texto. Documento e foto de família não entram aqui")
            continue
        try:
            texto = p.read_text("utf-8")
        except UnicodeDecodeError:
            problemas.append(f"{nome}: não é texto em UTF-8")
            continue
        for i, linha in enumerate(texto.split("\n"), 1):
            for tipo in dados_pessoais(linha, nome not in SEM_CODIGO):
                problemas.append(f"{nome}:{i}: parece {tipo}")
        if p.suffix == ".md":
            problemas += [f"{nome}: link quebrado: {a}" for a in links_quebrados(nome, texto, raiz)]
        if p.name == "SKILL.md":
            cabeca = re.match(r"---\n(.*?)\n---\n", texto, re.S)
            campos = dict(re.findall(r"(?m)^([\w-]+):\s*(.+)$", cabeca.group(1))) if cabeca else {}
            if campos.get("name") != p.parent.name or len(campos.get("description", "")) < 40:
                problemas.append(f"{nome}: o roteiro precisa de name igual ao da pasta e de uma description")
    return problemas


def main():
    problemas = conferir()
    for p in problemas:
        print(p)
    print(f"\n{len(problemas)} para olhar" if problemas else "Tudo certo: nenhum dado pessoal, link quebrado ou roteiro sem descrição")
    sys.exit(1 if problemas else 0)


if __name__ == "__main__":
    main()
