import contextlib
import io
import sys
import tempfile
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "ferramentas"))
import nomes  # noqa: E402
import novidades  # noqa: E402

FICHAS = """# Para dividir

## exemplo: Livro de sócios
- Tipo: arquivo
- Endereço: não conta

## Livros da filarmônica
- Tipo: arquivo
- Endereço: https://exemplo.com/filarmonica
- O que tem, lugar e anos: sócios, 1890 a 1940
- Para que serve: achar a profissão
- Como usar: pedir ao secretário
- Testei: procurei um nome que estava lá
- Dia: 26/12/2026
- Situação: nova

## Ler a margem primeiro
- Tipo: método
- Para que serve: andar depressa no livro
- Como fazer:
  1. Abrir a folha.
  2. Ler só o nome na margem.
- Exemplo: Bento, 1850
- Testei:
- Quando engana: margem cortada
- Dia: 26/12/2026

## Coisa antiga
- Tipo: arquivo
- Situação: mandada, https://exemplo.com/1
"""


class Novidades(unittest.TestCase):
    def setUp(self):
        pasta = tempfile.TemporaryDirectory()
        self.addCleanup(pasta.cleanup)
        self.casa = Path(pasta.name)
        self.fichas = self.casa / "PARA.md"
        self.fichas.write_text(FICHAS, "utf-8")
        self.lista = self.casa / "nomes.csv"
        nomes.gravar([
            nomes.linha("Capitão Bento de Souza Jatobá", outras_formas="Bento Jathobá"),
            nomes.linha("Rita Curió"),
        ], self.lista)
        for d in novidades.ONDE:
            (self.casa / d).mkdir(parents=True)
        self.guia = self.casa / "fontes" / "bahia.md"
        self.guia.write_text("# Bahia\n", "utf-8")

    def roda(self, *args):
        saida, velho = io.StringIO(), sys.argv
        sys.argv = ["x", "--fichas", str(self.fichas), "--lista", str(self.lista), "--raiz", str(self.casa), *map(str, args)]
        codigo = 0
        try:
            with contextlib.redirect_stdout(saida):
                novidades.main()
        except SystemExit as e:
            codigo = e.code or 0
        finally:
            sys.argv = velho
        return codigo, saida.getvalue()

    def test_mostra_so_as_novas_e_o_que_falta(self):
        codigo, s = self.roda("ver")
        self.assertEqual(codigo, 0)
        self.assertIn("2 para mandar", s)
        self.assertNotIn("exemplo", s)
        self.assertNotIn("Coisa antiga", s)
        self.assertRegex(s, r"Livros da filarmônica  \[arquivo\]\n  pronta")
        self.assertRegex(s, r"Ler a margem primeiro  \[método\]\n  falta: Testei")

    def test_so_o_titulo_nao_basta(self):
        for tipo, campos in (("método", novidades.CAMPOS["método"]), ("arquivo", novidades.CAMPOS[""])):
            self.fichas.write_text(f"## Filtrar por lugar\n- Tipo: {tipo}\n", "utf-8")
            s = self.roda()[1]
            self.assertIn("falta: " + ", ".join(campos), s)
            self.assertNotIn("pronta", s)

    def test_sem_comando_mostra(self):
        self.assertIn("2 para mandar", self.roda()[1])

    def test_avisa_quando_ja_existe(self):
        self.guia.write_text("Veja [aqui](http://www.exemplo.com/filarmonica/).\n", "utf-8")
        self.assertIn("já está em fontes/bahia.md (endereço exemplo.com/filarmonica)", self.roda()[1])
        self.guia.write_text("- **Ler a MARGEM primeiro**: sempre.\n", "utf-8")
        self.assertIn("já está em fontes/bahia.md (mesmo título)", self.roda()[1])

    def test_pega_nome_da_familia(self):
        for frase in ("achei Bento Jatobá ali", "o cap. Bento Jathobá", "BENTO DE SOUZA assinou", "família Souza Jatobá", "Rita  Curio"):
            self.fichas.write_text(FICHAS.replace("sócios, 1890", frase + ", 1890"), "utf-8")
            codigo, s = self.roda()
            self.assertEqual(codigo, 1, frase)
            self.assertIn("OLHE ANTES: pode ser da sua família", s, frase)

    def test_nome_solto_nao_alarma(self):
        self.fichas.write_text(FICHAS.replace("sócios, 1890", "rua São Bento, Santa Rita, árvore jatobá, 1890"), "utf-8")
        self.assertEqual(self.roda()[0], 0)

    def test_texto_olha_outros_arquivos(self):
        self.guia.write_text("# Bahia\n\nLivro com Rita Curió\n", "utf-8")
        codigo, s = self.roda("texto", self.guia)
        self.assertEqual(codigo, 1)
        self.assertIn("bahia.md:3: pode ser da sua família: Rita Curió", s)
        self.guia.write_text("# Bahia\n", "utf-8")
        self.assertEqual(self.roda("texto", self.guia)[0], 0)

    def test_mandada_muda_so_a_ficha_certa(self):
        self.assertEqual(self.roda("mandada", "livros da filarmonica", "--link", "https://exemplo.com/2")[0], 0)
        self.assertEqual(self.roda("mandada", "Ler a margem primeiro", "--link", "https://exemplo.com/3")[0], 0)
        t = self.fichas.read_text("utf-8")
        self.assertIn("- Situação: mandada, https://exemplo.com/2\n\n## Ler", t)
        self.assertIn("- Situação: mandada, https://exemplo.com/3\n\n## Coisa antiga", t)
        self.assertIn("mandada, https://exemplo.com/1", t)
        self.assertIn("## exemplo: Livro de sócios\n- Tipo: arquivo\n- Endereço: não conta\n", t)
        self.assertIn("Nada novo", self.roda()[1])
        self.assertEqual(self.roda("mandada", "não existe", "--link", "x")[0], 1)

    def test_sem_lista_e_sem_fichas_avisa(self):
        self.lista.unlink()
        self.assertIn("sem minha-familia/nomes.csv", self.roda()[1])
        self.fichas.unlink()
        self.assertIn("Ainda não há", self.roda()[1])

    def test_modelo_nao_conta_como_novidade(self):
        modelo = (RAIZ / "modelos" / "PARA-O-REPOSITORIO.md").read_text("utf-8")
        self.assertEqual(novidades.fichas(modelo), [])
        for _, campos, _ in novidades.fichas(modelo.replace("## exemplo: ", "## ")):
            self.assertEqual(novidades.faltam(campos), [])


if __name__ == "__main__":
    unittest.main()
