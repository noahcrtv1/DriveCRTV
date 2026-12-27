#!/usr/bin/env python3
"""Diz em que livro, folha e termo está o registro, pela matrícula da certidão.

São 32 números (art. 473 do Provimento 149/2023 do CNJ). Vale para certidão
de nascimento, casamento e óbito. Não confere o dígito verificador.

Uso:
  python3 matricula.py "000000 01 55 1935 1 00012 034 0000567 00"

Matrícula de pessoa viva é dado pessoal: não publique.
"""
import re
import sys

TIPOS = {
    "1": "nascimento (livro A)",
    "2": "casamento (livro B)",
    "3": "casamento religioso com efeito civil (livro B auxiliar)",
    "4": "óbito (livro C)",
    "5": "natimorto (livro C auxiliar)",
    "6": "proclamas (livro D)",
    "7": "outros atos (livro E)",
}


def ler(matricula):
    n = re.sub(r"\D", "", matricula)
    if len(n) != 32:
        raise ValueError(f"a matrícula tem 32 números; aqui há {len(n)}")
    if n[8:10] != "55":
        raise ValueError("os números 9 e 10 deviam ser 55 (registro civil); confira se copiou certo")
    if n[14] not in TIPOS:
        raise ValueError(f"tipo de livro desconhecido: {n[14]}")
    return {
        "cartório (código nacional)": n[:6],
        "acervo": "do próprio cartório" if n[6:8] == "01" else f"{n[6:8]}, de cartório incorporado",
        "ano do registro": n[10:14],
        "tipo": TIPOS[n[14]],
        "livro": str(int(n[15:20])),
        "folha": str(int(n[20:23])),
        "termo": str(int(n[23:30])),
    }


if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        sys.exit(__doc__)
    try:
        for campo, valor in ler(" ".join(sys.argv[1:])).items():
            print(f"{campo}: {valor}")
    except ValueError as erro:
        sys.exit(f"Não deu: {erro}")
