---
name: jornais
description: Varre a Hemeroteca Digital, diários oficiais, almanaques, relatórios e boletins atrás de menções a parentes, com nível de certeza e recorte. Use em "procura nos jornais", "ele saiu no diário oficial?", ou quando alguém teve cargo, farda, loja ou escola.
argument-hint: "[nome ou ramo, cidade, anos]"
---

# Jornais e diários

Alvo: $ARGUMENTS

Leia `metodos/09-jornais.md`.

1. **Liste o que buscar**: nome inteiro, só o sobrenome raro, nome com o cargo, nome do pai seguido de "e de" (editais de casamento), grafias antigas.
2. **Comece pela contagem por estado** na Hemeroteca (`https://memoria.bn.gov.br/hdb/uf.aspx`), todos os períodos. Ela não pede código e já mostra em que jornal e ano há ocorrência.
3. **Abra uma aba por jornal** e peça à pessoa que digite os códigos de uma vez. Depois leia. Passe páginas pela seta, não pelo endereço.
4. **Ache o jornal da cidade**, mesmo pequeno. Poucas dezenas de páginas? Leia todas: a busca perde gente.
5. **Diário oficial e da justiça** do estado: edital de casamento, nomeação, férias, aposentadoria, eleitor, inventário, recurso trabalhista.
6. **Almanaque, relatório de província, anais da assembleia**: profissão, endereço, patente, escola.
7. Achou o nome num discurso ou briga de jornal? Leia as páginas seguintes até o fim da história.

Texto da página na mão? Passe pela lista (`python3 ferramentas/nomes.py texto`). A coluna que fala de um costuma citar outro, e o aviso de missa lista a família.

Zero não prova nada: teste a busca com um nome que você já viu na página.

Cada menção vai para `minha-familia/MENCOES-EM-JORNAIS.md`: jornal, data, página, frase, nível, recorte. Anote também **quem não é parente**, para não pesquisar de novo. Edital recente cita gente viva: guarde só a parte dos pais.

Achado com história boa: conte a história para a pessoa (roteiro `historia`).
