#!/usr/bin/env python3
"""Testes do monta.py. Só usa o que já vem no Python.

  python3 teste_monta.py
"""
import contextlib, io, json, pathlib, re, shutil, sys, tempfile, unittest

AQUI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
sys.dont_write_bytecode = True
import monta  # noqa: E402

EXEMPLO = AQUI.parent.parent / 'exemplo' / 'arvore' / 'dados'
HOJE = 2026
PNG = b'\x89PNG\r\n\x1a\n' + b'\0' * 40


def dados_de(pagina):
    return json.loads(re.search(r'<script type="application/json" id="dados">(.*?)</script>', pagina, re.S)[1])


class Base(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.pasta = pathlib.Path(t.name)
        self.dados, self.fotos = self.pasta / 'dados', self.pasta / 'fotos'
        self.fotos.mkdir()

    def grava(self, **arquivos):
        self.dados.mkdir(exist_ok=True)
        for nome, x in arquivos.items():
            (self.dados / f'{nome}.json').write_text(json.dumps(x, ensure_ascii=False), 'utf-8')

    def monta(self, sem_vivos=False):
        pagina, avisos, conta = monta.monta(self.dados, self.fotos, sem_vivos, hoje=HOJE)
        return pagina, dados_de(pagina), avisos, conta


class Exemplo(Base):
    def setUp(self):
        super().setUp()
        shutil.copytree(EXEMPLO, self.dados)
        self.cru = json.loads((EXEMPLO / 'pessoas.json').read_text('utf-8'))['pessoas']
        self.vivos = [p['nome'] for p in self.cru if p.get('vivo')]
        self.vivos += [f['nome'] for p in self.cru for x in p.get('irmaos', []) for f in x.get('filhos', []) if f.get('vivo')]

    def test_monta_pela_linha_de_comando(self):
        saida = self.pasta / 'pagina.html'
        with contextlib.redirect_stdout(io.StringIO()) as o:
            monta.main([str(self.dados), str(self.fotos), str(saida)])
        self.assertIn(f'Pessoas: {len(self.cru)}', o.getvalue())
        pagina = saida.read_text('utf-8')
        for resto in ('/*CSS*/', '/*JS*/', '/*DADOS*/', '/*TITULO*/'):
            self.assertNotIn(resto, pagina)
        self.assertIn('<title>Família Jequitibá', pagina)
        # links para clicar podem existir. Buscar algo na internet ao abrir, não.
        self.assertEqual(re.findall(r'src="https?://|<link[^>]+href="https?://|@import|url\(["\']?https?://|fetch\(', pagina), [])

    def test_exemplo_tem_de_tudo(self):
        _, d, _, conta = self.monta()
        self.assertEqual({p['nivel'] for p in d['pessoas']}, monta.NIVEIS)
        self.assertEqual(max(monta.ger(p['pos']) for p in d['pessoas']), 6)
        self.assertEqual(conta['documentos'], len(d['documentos']))
        for x in d['documentos']:
            self.assertTrue(x['explicacao'].startswith('Exemplo inventado.'), x['slug'])
            self.assertIsNone(x['link'])

    def test_exemplo_so_avisa_dos_vivos(self):
        _, _, avisos, _ = self.monta()
        self.assertEqual([a for a in avisos if 'pessoa viva' not in a], [])

    def test_de_quem_esta_vivo_so_nome_e_sexo(self):
        _, d, avisos, conta = self.monta()
        self.assertEqual(conta['vivos'], 3)
        for p in d['pessoas']:
            if p['vivo']:
                self.assertEqual(set(p), {'pos', 'nome', 'sexo', 'vivo', 'nivel'})
        vivas = {p['pos'] for p in d['pessoas'] if p['vivo']}
        self.assertEqual([x for doc in d['documentos'] for x in doc['papeis'] if x.get('pos') in vivas], [])
        self.assertTrue(any('cita pessoa viva' in a for a in avisos))

    def test_sem_vivos_tira_os_nomes_do_arquivo(self):
        saida = self.pasta / 'sem.html'
        with contextlib.redirect_stdout(io.StringIO()):
            monta.main([str(self.dados), str(self.fotos), str(saida), '--sem-vivos'])
        pagina = saida.read_bytes()
        for nome in self.vivos:
            self.assertNotIn(nome.encode(), pagina)
            self.assertNotIn(nome.split()[0].encode(), pagina)
        d = dados_de(pagina.decode('utf-8'))
        self.assertTrue(d['familia']['sem_vivos'])
        self.assertEqual({p['nome'] for p in d['pessoas'] if p['vivo']}, {'Pessoa viva'})
        self.assertIn('Otávio Jequitibá', {p['nome'] for p in d['pessoas']}, 'o nome de quem morreu fica')

    def test_registro_de_nascimento_de_vivo(self):
        _, d, avisos, _ = self.monta()
        self.assertTrue(any('registro de uma pessoa viva' in a for a in avisos))
        self.assertIn('07/10/1958', [x['data'] for x in d['documentos']])
        _, d, avisos, _ = self.monta(True)
        self.assertNotIn('07/10/1958', [x['data'] for x in d['documentos']])
        self.assertTrue(any('não entrou nesta versão' in a for a in avisos))

    def test_sem_vivos_guarda_as_ligacoes(self):
        _, d, _, _ = self.monta(True)
        slugs = {x['slug'] for x in d['documentos']}
        citados = [s for p in d['pessoas'] for f in p.get('fatos', []) for s in f['docs']]
        citados += re.findall(r'\[\[([\w-]+)\|', json.dumps(d['historias'], ensure_ascii=False))
        self.assertTrue(citados)
        self.assertEqual([s for s in citados if s not in slugs], [])

    def test_posicao_fora(self):
        _, d, _, _ = self.monta()
        self.assertEqual(d['familia']['fora'], [10])
        self.cru.append({'pos': 20, 'nome': 'Fulano Ipê', 'sexo': 'M', 'nivel': 'pista', 'anos': '1850 a 1900'})
        self.grava(pessoas={'pessoas': self.cru})
        pagina, _, avisos, _ = self.monta()
        self.assertNotIn('Fulano', pagina)
        self.assertTrue(any('posição 20 fora' in a for a in avisos))

    def test_sem_familia_json(self):
        (self.dados / 'familia.json').unlink()
        _, d, _, _ = self.monta()
        self.assertEqual(d['familia']['titulo'], 'Nossa família')
        self.assertEqual(d['familia']['fora'], [])
        self.assertEqual([d['familia']['ramos'][str(i)]['nome'] for i in (4, 5, 6, 7)], ['Jequitibá', 'Ipê', 'Sabiá', 'Aroeira'])


class Vivos(Base):
    """Quem não tem notícia de morte e pode estar vivo é tratado como vivo."""

    def situacao(self, **p):
        self.grava(pessoas={'pessoas': [{'pos': 1, 'nome': 'Clara Sabiá', 'vivo': True}, {'pos': 2, 'nome': 'Renato Jequitibá', 'sexo': 'M', 'nivel': 'certo', **p}]})
        _, d, avisos, _ = self.monta()
        return d['pessoas'][1]['vivo'], [a for a in avisos if 'tratada como viva' in a]

    def test_novo_e_sem_morte(self):
        for p in ({'nasc': {'ano': 1950}}, {'nasc': {'texto': 'por volta de 1950'}}, {'anos': 'nasceu em 1950'}, {}, {'nasc': {'ano': 1950}, 'morte': {'texto': 'não se sabe se já morreu'}}):
            vivo, avisos = self.situacao(**p)
            self.assertTrue(vivo, p)
            self.assertEqual(len(avisos), 1, p)

    def test_com_morte_ou_muito_antigo(self):
        for p in ({'nasc': {'ano': 1950}, 'morte': {'ano': 2001}}, {'anos': '1950 a 2001'}, {'morte': 'Já morreu'}, {'nasc': {'ano': 1950}, 'morte': {'texto': 'já falecido'}}, {'nasc': {'ano': HOJE - monta.IDADE}}):
            vivo, avisos = self.situacao(**p)
            self.assertFalse(vivo, p)
            self.assertEqual(avisos, [], p)

    def test_vivo_perde_o_resto_da_ficha(self):
        self.situacao(nasc={'ano': 1950, 'lugar': 'recife'}, historia=['Mora na rua das Flores.'])
        self.assertNotIn('rua das Flores', self.monta()[0])

    def test_parentes(self):
        self.grava(pessoas={'pessoas': [{'pos': 1, 'nome': 'Clara Sabiá', 'vivo': True}, {'pos': 2, 'nome': 'Renato Jequitibá', 'nivel': 'certo', 'anos': '1940 a 2001', 'irmaos': [
            {'nome': 'Zeca Jequitibá', 'sexo': 'M', 'anos': 'nasceu em 1945', 'nota': 'Mora na rua das Flores.'}, {'nome': 'Nina Jequitibá', 'sexo': 'F', 'anos': '1938 a 1990'}]}]})
        _, d, avisos, _ = self.monta()
        zeca, nina = d['pessoas'][1]['irmaos']
        self.assertTrue(zeca['vivo'])
        self.assertFalse({'anos', 'nota'} & set(zeca))
        self.assertEqual((nina['vivo'], nina['anos']), (False, '1938 a 1990'))
        self.assertTrue(any('Zeca' in a for a in avisos))


class SemNomes(Base):
    def troca(self, texto, vivos=None, mortos=('Otávio Jequitibá',), lugares=()):
        return monta.Esconde(vivos or {'Clara Sabiá Jequitibá': 'F', 'Renato Jequitibá': 'M'}, set(mortos), lugares).texto(texto)

    def test_textos(self):
        for antes, depois in {
            'A carta está com a Clara.': 'A carta está com uma pessoa viva.',
            'A foto da Clara e do Renato.': 'A foto de uma pessoa viva e de uma pessoa viva.',
            'Deu o livro a Renato.': 'Deu o livro a uma pessoa viva.',
            'CLARA SABIA JEQUITIBA guardou.': 'Pessoa viva guardou.',
            'Clara Jequitibá guardou.': 'Pessoa viva guardou.',
            'Otávio Jequitibá morreu.': 'Otávio Jequitibá morreu.',
            'A manhã estava clara.': 'A manhã estava clara.',
            'Batizado em Santa Clara.': 'Batizado em Santa Clara.',
        }.items():
            self.assertEqual(self.troca(antes), depois)

    def test_primeiro_nome_repetido_na_familia(self):
        e = dict(vivos={'Renato Jequitibá': 'M'}, mortos=('Renato Curió',))
        self.assertEqual(self.troca('Renato Curió e Renato Jequitibá.', **e), 'Renato Curió e uma pessoa viva.')
        self.assertEqual(self.troca('Renato era ferreiro.', **e), 'Renato era ferreiro.')

    def test_foto_de_papel_com_vivo_nao_entra(self):
        for n in ('a.png', 'b.png'):
            (self.fotos / n).write_bytes(PNG)
        self.grava(pessoas={'pessoas': [{'pos': 1, 'nome': 'Clara Sabiá', 'sexo': 'F', 'vivo': True}, {'pos': 2, 'nome': 'Otávio Sabiá', 'nivel': 'certo', 'anos': '1940 a 2001'}]},
                   documentos={'documentos': [{'slug': 'carta-de-clara', 'titulo': 'Carta', 'tipo': 'carta', 'foto': 'a.png', 'link': 'https://exemplo.test/clara', 'papeis': [{'pos': 1, 'papel': 'quem escreveu'}, {'pos': 2, 'papel': 'quem recebeu'}]},
                                              {'slug': 'obito-otavio', 'titulo': 'Óbito de Otávio', 'tipo': 'óbito', 'foto': 'b.png', 'papeis': [{'pos': 2, 'papel': 'o falecido'}]}]})
        self.assertEqual(self.monta()[3]['fotos'], 2)
        pagina, d, avisos, conta = self.monta(True)
        self.assertEqual(conta['fotos'], 1)
        self.assertIsNone(d['documentos'][0]['foto'])
        self.assertIsNone(d['documentos'][0]['link'])
        self.assertIn(d['documentos'][1]['foto'], d['fotos'])
        self.assertNotIn('carta-de-clara', pagina)
        self.assertTrue(any('foto não entrou' in a for a in avisos))


class DadosRuins(Base):
    def test_pula_e_avisa(self):
        self.grava(
            pessoas={'pessoas': [{'pos': 1, 'nome': 'Clara Sabiá', 'vivo': True}, {'pos': 1, 'nome': 'Repetida'}, {'pos': 'dois', 'nome': 'Sem posição'}, {'pos': 3}, 'texto solto',
                                 {'pos': 4, 'nome': 'Otávio Jequitibá', 'nivel': 'inventado', 'anos': '1900 a 1950', 'fatos': [{'ano': 1900}, {'ano': '1901', 'texto': 'Nasce.', 'lugar': 'sem-ficha', 'docs': ['nao-existe']}]}]},
            documentos={'documentos': [{'slug': 'bom', 'titulo': 'Bom', 'link': 'javascript:alert(1)', 'foto': 'nao-tem.jpg', 'papeis': [{'pos': 99, 'papel': 'pai'}]}, {'slug': 'bom', 'titulo': 'Repetido'}, {'slug': 'sem titulo'}, 7]},
            lugares={'lugares': [{'slug': 'x', 'nome': 'X', 'lat': 'dez', 'lon': 1}]},
            historias={'historias': [{'slug': 'h', 'titulo': 'H', 'blocos': [{'t': 'p', 'x': 'Um [[some|papel]].'}, {'t': 'cita'}, {'t': 'dança'}, {'t': 'cap'}]}, {'slug': 'vazia'}]})
        _, d, avisos, conta = self.monta()
        self.assertEqual([p['pos'] for p in d['pessoas']], [1, 4])
        self.assertEqual([x['slug'] for x in d['documentos']], ['bom'])
        self.assertIsNone(d['documentos'][0]['link'])
        self.assertIsNone(d['documentos'][0]['foto'])
        self.assertEqual((conta['lugares'], conta['historias']), (0, 1))
        self.assertEqual([b['t'] for b in d['historias'][0]['blocos']], ['p', 'cap'])
        self.assertEqual(d['pessoas'][1]['nivel'], 'familia')
        self.assertEqual(d['pessoas'][1]['fatos'][0]['ano'], 1901)
        tudo = '\n'.join(avisos)
        for t in ('pessoa pulada', 'item pulado', 'nível desconhecido', 'fato pulado', 'documento pulado', 'o link não começa com http', 'foto não encontrada', 'lugar pulado', 'história pulada', 'blocos pulados, de tipo desconhecido ou vazios: 2',
                  'documento citado não existe: nao-existe', 'documento citado não existe: some', 'lugar sem ficha: sem-ficha', 'posição que não existe: 99', 'o filho dela ou dele (2)'):
            self.assertIn(t, tudo)

    def test_json_quebrado(self):
        self.grava(pessoas={'pessoas': [{'pos': 1, 'nome': 'Clara Sabiá', 'vivo': True}]})
        (self.dados / 'documentos.json').write_text('{"documentos": [', 'utf-8')
        self.assertTrue(any('documentos.json: não deu para ler' in a for a in self.monta()[2]))

    def test_sem_pessoas_para_com_recado(self):
        self.dados.mkdir()
        with self.assertRaises(SystemExit):
            self.monta()
        self.grava(pessoas={'pessoas': [{'pos': 2, 'nome': 'Otávio'}]})
        with self.assertRaises(SystemExit):
            self.monta()

    def test_texto_nao_fecha_o_script(self):
        self.grava(pessoas={'pessoas': [{'pos': 1, 'nome': 'Otávio </script><b>', 'anos': '1900 a 1950', 'nivel': 'certo'}]}, familia={'titulo': 'A & <b>'})
        pagina, d, _, _ = self.monta()
        self.assertEqual(d['pessoas'][0]['nome'], 'Otávio </script><b>')
        self.assertIn('<title>A &amp; &lt;b&gt;', pagina)

    def test_sem_sips_avisa_e_segue(self):
        (self.fotos / 'a.png').write_bytes(PNG)
        self.grava(pessoas={'pessoas': [{'pos': 1, 'nome': 'Clara Sabiá', 'vivo': True}]}, documentos={'documentos': [{'slug': 'a', 'titulo': 'A', 'foto': 'a.png'}]})
        guarda = monta.TETO, monta.shutil.which
        self.addCleanup(lambda: (setattr(monta, 'TETO', guarda[0]), setattr(monta.shutil, 'which', guarda[1])))
        monta.TETO, monta.shutil.which = 1000, lambda _: None
        _, d, avisos, _ = self.monta()
        self.assertEqual(len(d['fotos']), 1)
        self.assertTrue(any('sips' in a for a in avisos))


if __name__ == '__main__':
    unittest.main()
