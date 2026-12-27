# Jornais, diários oficiais e almanaques

## Hemeroteca Digital Brasileira
[memoria.bn.gov.br/hdb](https://memoria.bn.gov.br/hdb/periodico.aspx), da Biblioteca Nacional. Grátis. Em 14/12/2026 a Biblioteca avisava que o acervo voltou ao ar e ainda está sendo completado aos poucos: zero hoje pode virar achado no mês que vem.

**Começo certo:** a [busca por local](https://memoria.bn.gov.br/hdb/uf.aspx). Se abrir na aba "Periódico", clique em "Local". Escolha o estado, todos os períodos, todos os jornais, e a frase entre aspas. Volta a contagem por jornal, sem pedir código. "Lista de ocorrências" dá ano e edição: já é uma linha do tempo.

**O código de verificação** aparece ao abrir a página e volta depois de umas 15 ou 20. Quem digita é a pessoa.
- Abra uma aba por jornal, a pessoa digita todos de uma vez, e só depois comece a ler.
- Passe as páginas pela seta. Abrir pelo endereço pede código na hora.
- Na mesma aba dá para trocar a palavra da busca sem novo código.
- Guarde a captura de cada página difícil.

O endereço já abre com a busca: `memoria.bn.gov.br/DocReader/docreader.aspx?bib=CODIGO&pesq=FRASE`.

**Leitura:** passe o mouse em cima da página e aparece a barra de ampliar. Use "ajustar à largura": a letra fica legível e a marca verde fica no lugar certo. "100%" às vezes centra no lugar errado.

## Buscar em jornal
- Uma palavra só, o sobrenome mais raro.
- A grafia muda: "de Almeida" sai como "d'Almeida".
- A busca com aspas junta frases vizinhas: "Fulano Silva. Rocha disse" conta como "Silva Rocha". Abra a página.
- Nome partido em duas linhas some da busca. Zero não é ausência.
- Sobrenome que é palavra comum traz anúncio de loja.
- Descobriu a profissão? Mude a busca. O jornal da categoria noticia luto e casamento dos colegas.

## Opcional: pela rua ou pelo trabalho
Gasta muito. Só use quando a busca pelo nome falhou **e** você já sabe, por um papel, a rua com número, a loja ou a fábrica. Com "lavrador" e nome de cidade não adianta.

**Antes, esgote o nome.** Procure só os dois sobrenomes, entre aspas: `"Jatobá Curió"`. Sem o primeiro nome aparece mais, e também aparece outra gente: confira a época.

Depois procure `"rua do Ipê, 23"` ou a firma. Firma também sai errada: tente `"Sabiá & Filhos"` e `"Sabia & Filhos"`. O filtro de local é o estado, não a cidade. O de tempo é a década, como 1940 a 1949. Escolha os dois **antes** de contar. Passou de umas 50 ocorrências na década? Junte a cidade à frase ou desista.

Espere a contagem terminar. Enquanto carrega, a tela mostra 0 em tudo, e isso não é zero.

Achou? Confirme com um segundo dado, porque a casa e a firma tinham mais gente.

## Onde está a gente comum
- **Agradecimentos, missas e convites de enterro** rendem mais que notícia: data da morte, apelido, nome de casada.
- **Páginas 2 e 3**: editais, jurados, eleitores, dívidas, anúncios.
- **Despachos do governo**: professor pedindo carteira, pensão, pagamento.
- **Imposto sobre casas** é lista de vizinhos. Olhe os nomes de cima e de baixo.
- **Aniversários**: compare o dia com o do batismo.
- **Assinantes** de jornal literário.

## Data da morte pelo jornal
- **"Faleceu ontem"** conta a partir da carta ou da notícia, não do jornal. Suba a coluna até achar a data da carta: o jornal pode ser de semanas depois.
- **Alguém com cargo público some dos óbitos da cidade?** Pode ter morrido fora. Procure nos jornais da capital do país, inclusive nas cartas do estrangeiro. Quem tirava licença de saúde muitas vezes ia para a Europa, e o óbito de lá pode trazer o nome dos pais.

O jornal da cidade é pequeno? Leia tudo. A busca achou duas menções, a leitura a olho achou a terceira na mesma página.

O jornal sumiu? Os vizinhos falam dele. Procure o título e a pessoa nos jornais grandes e nos anais da assembleia do mesmo ano. O nome do jornal nem sempre traz o da cidade: ache a lista no catálogo de microfilmes do arquivo do estado.

## Diário oficial e da justiça
Alguns tribunais e estados têm o acervo com busca por palavra. Procure:
- edital de casamento, pelo nome do **pai** seguido de "e de": aparecem os irmãos que a família esqueceu;
- nomeação, férias, salário-família (diz esposa e filhos), aposentadoria;
- alistamento eleitoral dos anos 1930 em diante;
- inventário e arrolamento;
- recurso trabalhista, com o nome do empregado e da empresa;
- homenagem de centenário: conte 100 anos do nascimento.

Boletim Eleitoral, 1946 a 1952: lista de eleitores excluídos por morte, com a data.

Edital recente cita gente viva. Guarde só a parte dos pais.

## Processo antigo pelo número
O número velho vira o novo (`NNNNNNN-DD.AAAA.J.TR.OOOO`) e o dígito se calcula:

```bash
python3 ferramentas/processo.py 0003741 2019 2 00 0000
```

A consulta do tribunal mostra partes, datas e se os autos foram eliminados. Veja isso antes de pedir vista.

## Almanaques e relatórios
- **Almanaque**: profissão, rua, patente, irmandade. Procure a lista de sinais nas primeiras páginas: pode ser medalha ou título.
- **Relatório de presidente de província**: mapas de professores, com freguesia, nomeação e número de alunos. Muitos no [Internet Archive](https://archive.org).
- **Anais da Câmara e das assembleias**: discurso de deputado às vezes transcreve a ficha inteira de um militar. Achou o nome? Folheie as páginas seguintes: a história pode estar seis páginas depois.

Texto de adversário é bom para data, cargo e lugar. Não serve para dizer quem tinha razão.
