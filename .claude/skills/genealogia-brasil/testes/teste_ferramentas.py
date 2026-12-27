import re
import sys
import tempfile
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "ferramentas"))
import buscar_texto  # noqa: E402
import confere  # noqa: E402
import grafias  # noqa: E402
import indice_apeb  # noqa: E402
import matricula  # noqa: E402
import processo  # noqa: E402


class Grafias(unittest.TestCase):
    def test_trocas_conhecidas(self):
        for nome, espera in [("Menezes", "meneses"), ("Moraes", "morais"), ("Sylva", "silva"), ("Philippe", "filippe"), ("Assunção", "asuncao")]:
            self.assertIn(espera, grafias.variantes(nome), nome)

    def test_regex_pega_o_nome_e_as_variantes(self):
        for nome in ("Menezes", "Baptista", "Jatobá", "Araújo", "Conceição"):
            rx = re.compile(grafias.expressao(nome))
            self.assertTrue(rx.fullmatch(buscar_texto.limpar(nome)), nome)
            for v in grafias.variantes(nome, duas=True):
                self.assertTrue(rx.fullmatch(v), f"{nome}: {v}")

    def test_nao_dobra_a_primeira_letra(self):
        self.assertFalse([v for v in grafias.variantes("Menezes") if v.startswith("mm")])


class Busca(unittest.TestCase):
    def procura(self, texto, nome, com_grafias=False):
        p = grafias.expressao(nome) if com_grafias else re.escape(buscar_texto.limpar(nome))
        return buscar_texto.procurar(texto, {nome: re.compile(r"(?<!\w)" + p + r"(?!\w)")})[nome]

    def test_acento_pagina_e_quebra(self):
        texto = "nada aqui\fo tenente Bento JATOBÁ casou\fe Bento Jato-\nba morreu"
        self.assertEqual([n for n, _ in self.procura(texto, "Jatobá")], [2, 3])

    def test_letras_separadas(self):
        self.assertEqual(len(self.procura("J O R N A L  D E  C U R I O", "Curió")), 1)

    def test_grafia_antiga(self):
        self.assertFalse(self.procura("Rita de Menezes", "Meneses"))
        self.assertTrue(self.procura("Rita de Menezes", "Meneses", True))

    def test_paginas_marcadas(self):
        self.assertEqual(buscar_texto.paginas("=== p7\nabc\n=== p8\ndef")[1][0], 8)


class Certidao(unittest.TestCase):
    def test_le(self):
        r = matricula.ler("000000 01 55 1935 1 00012 034 0000567 00")
        self.assertEqual((r["ano do registro"], r["livro"], r["folha"], r["termo"]), ("1935", "12", "34", "567"))

    def test_recusa(self):
        for ruim in ("123", "0" * 32, "000000 01 55 1935 9 00012 034 0000567 00"):
            with self.assertRaises(ValueError):
                matricula.ler(ruim)


class Processo(unittest.TestCase):
    def test_numero_publico_do_cnj(self):  # processo do próprio CNJ, citado em notícia
        self.assertEqual(processo.montar(3741, 2019, 2, 0, 0), "0003741-14.2019.2.00.0000")
        self.assertTrue(processo.conferir("0003741-14.2019.2.00.0000")[0])
        self.assertFalse(processo.conferir("0003741-15.2019.2.00.0000")[0])


class Indice(unittest.TestCase):
    PAGINA = "1 TRIBUNAL DA RELACAO INVENTARIO 5 10 20\n1850 BENTO JATOBA RITA CURIO\nVILA INVENTADA 30 1\n2 TRIBUNAL DA RELACAO INVENTARIO 5 11 21\n1860 SIMAO IMBUIA VILA INVENTADA 12 4"

    def test_uma_linha_por_processo(self):
        for texto in ("=== p1\n" + self.PAGINA, self.PAGINA):
            r = indice_apeb.montar(texto)
            self.assertEqual(len(r), 2)
            self.assertIn("RITA CURIO VILA INVENTADA", r[0][1])


class Confere(unittest.TestCase):
    def test_acha_dado_pessoal(self):
        # partido em dois para o próprio teste não ser apontado
        casos = {
            "CPF": "meu cpf é 529.982." + "247-25",
            "telefone": "ligue (11) 91234" + "-5678",
            "e-mail": "fulano" + "@provedor.com.br",
            "matrícula de certidão": "123456 01 55" + " 1935 1 00012 034 0000567 00",
            "código de ficha do FamilySearch": "ficha " + "AB1C" + "-" + "2DE",
            "link de registro do FamilySearch": "ark:/61903/" + "1:1:" + "ABCD",
        }
        for tipo, linha in casos.items():
            self.assertIn(tipo, confere.dados_pessoais(linha), linha)

    def test_nao_reclama_a_toa(self):
        for linha in ("de 1851 a 1891 e de 1897-1902", "0003741-14.2019.2.00.0000", "atendimento@arquivo.sp.gov.br", "EAP703", "000000 01 55 1935 1 00012 034 0000567 00"):
            self.assertEqual(confere.dados_pessoais(linha), [], linha)

    def test_pega_foto_e_link_quebrado(self):
        with tempfile.TemporaryDirectory() as t:
            raiz = Path(t)
            (raiz / "certidao.jpg").write_bytes(b"\xff\xd8\xff")
            (raiz / "a.md").write_text("[b](nao-existe.md)", "utf-8")
            r = " ".join(confere.conferir(raiz))
            self.assertIn("certidao.jpg", r)
            self.assertIn("nao-existe.md", r)

    def test_pasta_da_familia_fica_fora_do_git(self):
        self.assertIn("minha-familia/", (RAIZ / ".gitignore").read_text("utf-8").split())


if __name__ == "__main__":
    unittest.main()
