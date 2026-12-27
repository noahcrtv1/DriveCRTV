import contextlib
import io
import sys
import tempfile
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "ferramentas"))
import arquivos  # noqa: E402
import nomes  # noqa: E402

DADOS = RAIZ / "exemplo" / "arvore" / "dados"


def roda(modulo, *args):
    saida, velho = io.StringIO(), sys.argv
    sys.argv = ["x", *map(str, args)]
    try:
        with contextlib.redirect_stdout(saida):
            modulo.main()
    except SystemExit as e:
        saida.write(str(e.code or ""))
    finally:
        sys.argv = velho
    return saida.getvalue()


class Base(unittest.TestCase):
    def setUp(self):
        self.pasta = tempfile.TemporaryDirectory()
        self.casa = Path(self.pasta.name) / "minha-familia"
        self.casa.mkdir()
        self.lista = self.casa / "nomes.csv"
        self.addCleanup(self.pasta.cleanup)

    def nomes(self, *args):
        return roda(nomes, *args, "--lista", self.lista)


class Lista(Base):
    def test_montar_nao_poe_vivo_nem_repete(self):
        self.nomes("montar", DADOS)
        antes = self.lista.read_text("utf-8-sig")
        for vivo in ("Clara", "Renato", "Lúcia"):
            self.assertNotIn(vivo, antes)
        self.assertIn("Olívia Embuia", antes)
        self.nomes("montar", DADOS)
        self.assertEqual(antes, self.lista.read_text("utf-8-sig"))

    def test_montar_guarda_o_que_a_pessoa_escreveu(self):
        self.nomes("montar", DADOS)
        self.nomes("anotar", "Firmina Bem-te-vi", "--forma", "Firmina Bentevy")
        self.nomes("anotar", "Tomé Imbuia", "--tipo", "ligado", "--quem", "testemunha em 1871")
        self.nomes("montar", DADOS)
        depois = self.lista.read_text("utf-8-sig")
        self.assertIn("Firmina Bentevy", depois)
        self.assertIn("testemunha em 1871", depois)

    def test_vivo_nao_entra_por_anotar(self):
        self.assertIn("não entra", self.nomes("anotar", "Bento Curió", "--nasceu", str(nomes.HOJE - 40)))
        self.assertFalse(self.lista.exists())

    def test_pai_e_filho_com_o_mesmo_nome(self):
        self.nomes("anotar", "Bento Jatobá", "--nasceu", "1840")
        self.nomes("anotar", "Bento Jatobá", "--nasceu", "1870", "--novo")
        self.assertEqual(len(nomes.ler(self.lista)), 2)
        self.assertIn("mais de uma", self.nomes("anotar", "Bento Jatobá", "--forma", "Bento Jatubá"))


class Aparece(Base):
    def setUp(self):
        super().setUp()
        self.nomes("montar", DADOS)

    def partes(self, texto, *args, nome="papel.txt"):
        p = self.casa / nome
        p.write_text(texto, "utf-8")
        saida, partes, atual = self.nomes("texto", p, *args), {}, ""
        for linha in saida.split("\n"):
            if linha[:1].isupper():
                atual = linha.split(",")[0].split(" (")[0]
            partes[atual] = partes.get(atual, "") + linha + "\n"
        return partes

    def test_avisa_quem_nao_foi_procurado(self):
        p = self.partes("recebi em matrimonio a Gaspar Jatubá e Carolina de tal, filha de Thomé Cambuci. Testemunhas M.el\nJiquitibá, casado, e o Alferes Raul Jatobá.", "--procurava", "Gaspar Jatobá", nome="1901_casamento_x.txt")
        self.assertIn("Gaspar Jatobá", p["QUEM VOCÊ PROCURAVA"])
        self.assertIn("Manuel Jequitibá", p["APARECEU SEM VOCÊ PROCURAR"])
        self.assertIn("Carolina Cambuci", p["APARECEU SEM VOCÊ PROCURAR"])
        self.assertIn("Thome Cambuci", p["SOBRENOME DA FAMÍLIA"])
        self.assertIn("Raul Jatobá", p["JÁ VISTO"])
        self.assertNotIn("Raul Jatobá", p["APARECEU SEM VOCÊ PROCURAR"])

    def test_filho_de_nao_vira_nome(self):
        p = self.partes("Gaspar, filho de Bento Aroeira, e Manuel, morador com Simão Jatobá.")
        self.assertNotIn("Gaspar Jatobá,", p.get("QUEM DA LISTA APARECE", ""))
        self.assertNotIn("Manuel Jequitibá,", p.get("QUEM DA LISTA APARECE", ""))

    def test_nome_de_casada_e_indice_invertido(self):
        self.assertIn("Firmina Bem-te-vi", self.partes("faleceu Firmina Jequitibá, viuva")["QUEM DA LISTA APARECE"])
        self.assertIn("Benedita Jatobá", self.partes("Jatobá, Benedicta, 1920")["QUEM DA LISTA APARECE"])

    def test_ano(self):
        self.assertIn("Olívia Imbuia", self.partes("a madrinha Olivia Embuia", "--ano", "1880")["O ANO NÃO DEIXA"])
        self.assertIn("era criança", self.partes("a madrinha Olivia Embuia", "--ano", "1905")["QUEM DA LISTA APARECE"])
        # sem o ano do papel, vale o que está escrito na página
        p = self.partes("inventario de 1790, herdeira Olivia Embuia")
        self.assertNotIn("QUEM DA LISTA APARECE", p)
        self.assertIn("Olivia Embuia", p["SOBRENOME DA FAMÍLIA"])  # pode ser uma antepassada

    def test_tabela_diz_a_linha(self):
        self.assertIn("linha 2", self.partes("nome\tano\nGASPAR JATOBA\t1920\n", nome="indice.tsv")["QUEM DA LISTA APARECE"])

    def test_nome_novo_nos_papeis_antigos(self):
        (self.casa / "velho.txt").write_text("testemunha Tomé Imbuia", "utf-8")
        self.nomes("anotar", "Tomé Imbuia")
        self.assertIn("velho.txt", self.nomes("texto", self.casa, "--so", "Tomé Imbuia"))

    def test_quem(self):
        self.assertIn("Pode ser:\n  Manuel Jequitibá", self.nomes("quem", "M.el Gequitibá", "--ano", "1900"))
        self.assertIn("outro primeiro nome", self.nomes("quem", "Tomé Cambuci"))
        self.assertIn("Ninguém parecido", self.nomes("quem", "Honório Gameleira"))

    def test_formas(self):
        s = self.nomes("formas", "Manuel Jequitibá")
        for x in ("M.el", "Gequitiba", "Inácio Jequitibá"):
            self.assertIn(x, s)

    def test_joao_nao_e_joana(self):
        self.nomes("anotar", "Joana Gameleira")
        self.assertNotIn("Joana Gameleira", self.partes("compareceu João Gameleira").get("QUEM DA LISTA APARECE", ""))


class Arquivos(Base):
    def arquivos(self, *args):
        return roda(arquivos, *args, "--casa", self.casa)

    def setUp(self):
        super().setUp()
        self.entrada = self.casa / "entrada"
        self.entrada.mkdir()
        self.foto = self.entrada / "IMG_1.jpg"
        self.foto.write_bytes(b"um")
        self.foto.with_suffix(".txt").write_text("Bento", "utf-8")

    def guarda(self, arquivo, ano="1871"):
        return self.arquivos("guardar", arquivo, "--ano", ano, "--tipo", "casamento", "--de", "Bento Jatobá", "--de", "Rita Curió", "--resumo", "Casam")

    def test_guarda_com_texto_e_indice(self):
        self.guarda(self.foto)
        novo = self.casa / "evidencias" / "1871_casamento_bento-jatoba.jpg"
        self.assertEqual(novo.read_bytes(), b"um")
        self.assertTrue(novo.with_suffix(".txt").exists())
        self.assertFalse(self.foto.exists())
        self.assertIn("1871_casamento", self.arquivos("achar", "Ritta Curio"))
        self.assertIn("Tudo no lugar", self.arquivos("ver"))

    def test_nunca_escreve_por_cima(self):
        self.guarda(self.foto)
        outra = self.entrada / "IMG_2.jpg"
        outra.write_bytes(b"dois")
        self.guarda(outra)
        self.assertEqual((self.casa / "evidencias" / "1871_casamento_bento-jatoba.jpg").read_bytes(), b"um")
        self.assertEqual((self.casa / "evidencias" / "1871_casamento_bento-jatoba_2.jpg").read_bytes(), b"dois")

    def test_repetido_fica_onde_esta(self):
        self.guarda(self.foto)
        copia = self.entrada / "IMG_1 (1).jpg"
        copia.write_bytes(b"um")
        self.assertIn("já está guardado", self.guarda(copia))
        self.assertTrue(copia.exists())
        self.assertIn("REPETIDOS", self.arquivos("ver"))

    def test_de_fora_so_copia(self):
        fora = Path(self.pasta.name) / "baixado.jpg"
        fora.write_bytes(b"tres")
        self.assertIn("Copiei", self.guarda(fora))
        self.assertTrue(fora.exists())

    def test_avisa_quando_o_nome_antigo_esta_citado(self):
        self.guarda(self.foto)
        (self.casa / "proposta.md").write_text("veja 1871_casamento_bento-jatoba.jpg", "utf-8")
        self.assertIn("proposta.md", self.guarda(self.casa / "evidencias" / "1871_casamento_bento-jatoba.jpg", "1872"))

    def test_ano_errado(self):
        self.assertIn("quatro números", self.guarda(self.foto, "71"))
        self.assertTrue(self.foto.exists())


if __name__ == "__main__":
    unittest.main()
