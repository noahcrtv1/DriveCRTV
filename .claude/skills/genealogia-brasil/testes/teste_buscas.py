import contextlib
import csv
import io
import sys
import tempfile
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "ferramentas"))
import buscas  # noqa: E402


class Diario(unittest.TestCase):
    def setUp(self):
        self.pasta = tempfile.TemporaryDirectory()
        self.addCleanup(self.pasta.cleanup)
        self.diario = Path(self.pasta.name) / "buscas.csv"

    def roda(self, *args):
        saida, velho = io.StringIO(), sys.argv
        sys.argv = ["x", "--diario", str(self.diario), *args]
        try:
            with contextlib.redirect_stdout(saida):
                buscas.main()
        except SystemExit as e:
            saida.write(str(e.code or ""))
        finally:
            sys.argv = velho
        return saida.getvalue()

    def anotar(self, **campos):
        padrao = dict(onde="FamilySearch, filme 004700000", lugar="Vila do Ipê", anos="1880-1885", procurei="Bento Jatobá", como="imagem", li="imagens 1 a 50", resultado="não achei")
        padrao.update(campos)
        return self.roda("anotar", *[x for c, v in padrao.items() if v for x in ("--" + c, v)])

    def test_ver_acha_sem_acento_e_respeita_os_anos(self):
        self.anotar()
        self.assertIn("Bento Jatobá", self.roda("ver", "vila do ipe"))
        self.assertIn("Bento Jatobá", self.roda("ver", "004700000", "--anos", "1884-1890"))
        self.assertIn("Ninguém", self.roda("ver", "vila do ipe", "--anos", "1900-1910"))

    def test_aberto_nao_e_lido(self):
        self.assertIn("Aberto não é lido", self.anotar(li=""))
        self.assertFalse(self.diario.exists())

    def test_ver_ignora_zeros_da_frente_grafia_e_abreviacao(self):
        self.anotar(onde="FamilySearch, filme 4700000", lugar="Nossa Senhora do Ipê, Mogi", procurei="Manoel Curió, Virg*")
        for pedido in ("004700000", "4700000", "N. S. do Ipê", "Moji", "Manuel Curió", "Virgínia"):
            self.assertIn("4700000", self.roda("ver", pedido), pedido)
        for pedido in ("4700001", "Joaquim", "Maranhão"):
            self.assertIn("Ninguém", self.roda("ver", pedido), pedido)

    def test_faltando_fecha_quando_leu_o_resto(self):
        self.anotar()
        self.assertIn("Nada pela metade", self.roda("faltando"))
        self.anotar(li="imagens 1 a 30", falta="31 a 50")
        self.assertIn("FICOU PELA METADE: 1", self.roda("faltando"))
        self.anotar(li="imagens 31 a 50", anos="1890-1895")
        self.assertIn("FICOU PELA METADE: 1", self.roda("faltando"), "outros anos não fecham")
        self.assertIn("Fechou", self.anotar(onde="filme 4700000", li="imagens 31 a 50"))
        self.assertIn("Nada pela metade", self.roda("faltando"))

    def test_zero_sem_teste(self):
        for i, zero in enumerate(("não achei", "0", "00", "não encontrado", "sem resultado", "não apareceu", "ninguém")):
            self.assertIn("sem teste", self.anotar(onde=f"filme 480000{i}", como="busca", li="", resultado=zero), zero)
        self.assertIn("ZERO SEM TESTE: 7", self.roda("faltando"))
        self.assertIn("sem teste", self.anotar(onde="filme 4900000", como="indice", li="", resultado="0"))
        self.assertIn("Fechou", self.anotar(onde="filme 4900000", como="índice", li="", resultado="0", teste="Rita Curió"))
        for achou in ("05 resultados", "3 resultados, nenhum é ele"):
            self.assertNotIn("sem teste", self.anotar(como="busca", li="", resultado=achou), achou)

    def test_site_que_falhou_nao_some(self):
        self.anotar(li="", resultado="erro do site, não pesquisado")
        self.assertIn("O SITE FALHOU: REFAZER: 1", self.roda("faltando"))
        self.anotar()
        self.assertIn("Nada pela metade", self.roda("faltando"))

    def test_planilha_que_trocou_o_separador_ou_as_letras(self):
        self.anotar()
        original = self.diario.read_text("utf-8-sig")
        com_virgula = io.StringIO()
        csv.writer(com_virgula).writerows(csv.reader(io.StringIO(original), delimiter=";"))
        for texto, formato in ((com_virgula.getvalue(), "utf-8"), (original, "cp1252")):
            self.diario.write_bytes(texto.encode(formato))
            self.anotar(procurei="Rita Curió")
            self.assertEqual([x["procurei"] for x in buscas.ler(self.diario)], ["Bento Jatobá", "Rita Curió"])
        self.diario.write_text("uma coisa;outra\n1;2\n", "utf-8")
        self.assertIn("Não entendi o cabeçalho", self.roda("ver", "Ipê"))

    def test_anos_sem_quatro_numeros_avisam(self):
        self.anotar()
        for anos in ("188", "século XIX"):
            self.assertIn("quatro números", self.roda("ver", "Ipê", "--anos", anos))
            self.assertIn("quatro números", self.anotar(anos=anos))

    def test_sinais_de_busca_na_frente_do_nome(self):
        self.anotar(procurei="-Bento")
        self.anotar(procurei="+Bento")
        self.assertEqual([x["procurei"] for x in buscas.ler(self.diario)], ["-Bento", "+Bento"])
        self.assertIn("; +Bento;", self.diario.read_text("utf-8-sig"), "sem o espaço, a planilha lê como conta")

    def test_busca_antiga_guarda_o_dia_dela(self):
        self.anotar(dia="2026-12-01")
        self.assertIn("2026-12-01", self.roda("ver", "Ipê"))

    def test_ponto_e_virgula_e_arquivo_sem_fim_de_linha(self):
        self.anotar(procurei="Bento; Simão")
        self.diario.write_bytes(self.diario.read_bytes().rstrip(b"\n"))
        self.anotar(procurei="Rita")
        self.assertEqual([x["procurei"] for x in buscas.ler(self.diario)], ["Bento; Simão", "Rita"])

    def test_ficha_vazia_tem_as_mesmas_colunas(self):
        cabecalho = (RAIZ / "modelos" / "buscas.csv").read_text("utf-8-sig").strip()
        self.assertEqual(cabecalho.split(";"), buscas.COLUNAS)


if __name__ == "__main__":
    unittest.main()
