---
name: fontes-novas
description: Explora e testa fontes que ainda não estão na lista. Acha arquivos, jornais, livros, índices e bases de uma cidade, estado, época ou assunto, prova que funcionam e anota como usar. Use em "tem mais algum lugar para procurar?", "explora fontes novas", "que arquivos existem em tal cidade", "o FamilySearch não tem".
argument-hint: "[cidade ou estado, época e assunto]"
---

# Explorar fontes novas

Alvo: $ARGUMENTS

Leia `metodos/13-fontes-novas.md`, `fontes/lista.md`, `fontes/nacional.md` e o arquivo do estado. O que já está lá não é novo.

## 1. Pense em quem escreveu sobre essa gente

Antes de buscar, liste quem tinha motivo para anotar o nome dela naquele lugar e época:

| Quem anotava | O que deixou |
|---|---|
| Igreja | batismo, casamento, óbito, irmandade, dispensa, ordenação de padre |
| Cartório | nascimento, escritura, procuração, testamento |
| Justiça | inventário, tutela, ação de liberdade, processo crime, trabalhista |
| Governo | nomeação, aposentadoria, eleitor, imposto, terra, escola |
| Exército, Marinha, Guarda Nacional | patente, fé de ofício, lista de tropa |
| Porto e polícia | passaporte, lista de bordo, hospedaria |
| Jornal | missa, anúncio, edital, aniversário |
| Empresa, sindicato, clube, Santa Casa | ficha, ata, sócio, internação, enterro |
| Historiador da cidade | livro, tese, blog, museu |

## 2. Busque em leque

Faça as buscas ao mesmo tempo. Para cada linha que faz sentido:

- arquivo público do estado e do município, e o "guia do acervo" de cada um;
- cúria e diocese (a de hoje e a da época);
- universidade da região: centro de documentação, repositório de teses;
- tribunal: memorial, acervo histórico, diário da justiça antigo;
- instituto histórico, academia de letras, biblioteca municipal, Santa Casa;
- Internet Archive, Google Livros, SciELO Livros, Biblioteca Digital do Senado, Brasiliana da USP;
- projetos de fora que fotografaram o Brasil: Biblioteca Britânica, universidades dos Estados Unidos, arquivos de Portugal, Itália, Espanha, Alemanha, Japão;
- **nota de rodapé de tese** sobre a cidade: o historiador já disse em que caixa está.

Muitos resultados para abrir? Use agentes, um por tipo de fonte.

## 3. Teste antes de dizer que serve

1. O endereço abre hoje?
2. O que cobre: lugar, anos, buracos.
3. Tem busca por nome, só índice, só imagem, ou é preciso ir lá?
4. **Controle:** procure um nome que com certeza está ali. Não voltou? A busca do site não presta, e zero ali não diz nada.
5. O `robots.txt` e os termos deixam programa entrar? Se não, a pessoa abre e você lê.
6. É grátis? Pede cadastro, código ou agendamento?

## 4. Use já

Passe os sobrenomes e as grafias do dossiê pela fonte nova. É o melhor teste e às vezes já traz o achado. PDF ou índice baixado: tire o texto e rode `python3 ferramentas/nomes.py texto ARQUIVO.txt`, que passa a **família inteira**, não só o ramo.

## 5. Anote

Em `minha-familia/FONTES-NOVAS.md`, uma ficha por fonte, com o modelo que está lá. Fonte que não serviu também entra, com o motivo.

## 6. Devolva para a galera

Fonte que serve a outras famílias e não está em `fontes/`: escreva a ficha em `minha-familia/PARA-O-REPOSITORIO.md`, sem nome de ninguém, e pergunte se pode mandar (roteiro `contribuir`). Só vai com o sim.
