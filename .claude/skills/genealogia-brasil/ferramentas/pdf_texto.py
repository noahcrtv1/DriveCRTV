#!/usr/bin/env python3
"""Tira o texto de um PDF, página por página, para usar em buscar_texto.py.

Usa o que houver no computador:
  - pdftotext (pacote poppler), em qualquer sistema;
  - no Mac, o leitor do próprio sistema, sem instalar nada.
Com --ocr, lê PDF que é só foto: no Mac com o leitor do sistema (pede as
ferramentas de desenvolvedor da Apple), nos outros com o ocrmypdf, se instalado.

Uso:
  python3 pdf_texto.py livro.pdf livro.txt
  python3 pdf_texto.py livro.pdf livro.txt --ocr
"""
import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

AQUI = Path(__file__).resolve().parent
JXA = """
ObjC.import('PDFKit');
function run(a) {
  var d = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(a[0]));
  if (d.isNil()) throw new Error('o Mac nao conseguiu abrir este PDF');
  var o = [];
  for (var i = 0; i < d.pageCount; i++) { var s = d.pageAtIndex(i).string; o.push(s.isNil() ? '' : ObjC.unwrap(s)); }
  $(o.join('\\n\\f\\n')).writeToFileAtomicallyEncodingError($(a[1]), true, 4, null);
}
"""


def rodar(comando):
    r = subprocess.run(comando, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"Não deu certo: {(r.stderr or r.stdout).strip()[-400:]}")
    if r.stderr.strip() and comando[0] == "swift":
        print("AVISO:", r.stderr.strip()[-300:])


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("pdf")
    ap.add_argument("saida")
    ap.add_argument("--ocr", action="store_true", help="lê a imagem das páginas (demora)")
    ap.add_argument("--rapido", action="store_true", help="no Mac, --ocr em segundos, com mais erro")
    args = ap.parse_args()
    pdf, saida = Path(args.pdf).resolve(), Path(args.saida).resolve()
    if not pdf.is_file():
        sys.exit(f"Não achei {pdf}")
    if saida == pdf:
        sys.exit("A saída não pode ser o próprio PDF")
    mac = sys.platform == "darwin"

    if args.ocr:
        if mac and shutil.which("swift"):
            rodar(["swift", str(AQUI / "ocr_mac.swift"), str(pdf), str(saida)] + (["rapido"] if args.rapido else []))
        elif shutil.which("ocrmypdf"):
            with tempfile.TemporaryDirectory() as t:
                rodar(["ocrmypdf", "--force-ocr", "-l", "por", "--sidecar", str(saida), str(pdf), str(Path(t) / "x.pdf")])
        else:
            sys.exit("Para ler foto: no Mac, rode xcode-select --install; nos outros, instale o ocrmypdf com o idioma por")
    elif shutil.which("pdftotext"):
        rodar(["pdftotext", "-enc", "UTF-8", str(pdf), str(saida)])
    elif mac:
        rodar(["osascript", "-l", "JavaScript", "-e", JXA, str(pdf), str(saida)])
    else:
        sys.exit("Instale o pdftotext (pacote poppler-utils no Linux, poppler no Windows)")

    texto = saida.read_text("utf-8", errors="replace")
    paginas = max(1, len(texto.rstrip("\n").rstrip("\f").split("\f")))
    letras = len("".join(texto.split()))
    print(f"{paginas} páginas, {letras} letras em {saida}")
    if not args.ocr and letras < 50 * paginas:
        print("Quase sem texto: este PDF deve ser foto. Rode de novo com --ocr")


if __name__ == "__main__":
    main()
