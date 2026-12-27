---
name: nomes
description: Monta e mantém a lista de nomes da família, com todas as formas e grafias já vistas, e passa cada documento por ela para achar parente que apareceu sem ser procurado. Use em "faz a lista de nomes", "quem é esse?", "esse nome já apareceu?", "tem mais alguém da família nesse papel?", e sempre que abrir um documento, livro ou índice novo.
argument-hint: "[um nome, um arquivo, ou vazio para montar ou completar a lista]"
---

# Lista de nomes

Pedido: $ARGUMENTS

Você abre um papel procurando uma pessoa, e outra da família está ali: testemunha, vizinha, madrinha, credora. Quem só olha o nome que procurava perde a melhor parte. A lista resolve isso.

Ela fica em `minha-familia/nomes.csv`, uma pessoa por linha, e abre no Excel. Leia `metodos/15-nomes-e-arquivos.md` na primeira vez.

## Montar

1. Já tem a árvore em HTML? `python3 ferramentas/nomes.py montar minha-familia/arvore/dados`. O script completa o que falta e nunca apaga.
2. Não tem? Leia o dossiê, as propostas e os conferidos e ponha uma pessoa por vez:

```bash
python3 ferramentas/nomes.py anotar "Olívia Imbuia" --sexo F --nasceu 1901 --conjuge "Evaristo Sabiá" --ramo Sabiá --quem "bisavó"
```

3. Ponha **todos**, não só os antepassados: irmãos, tios, cônjuges, segundos casamentos, sogros.
4. Ponha também quem anda em volta, com `--tipo ligado`: padrinho, testemunha, padre, vizinho, credor, dono da casa. Muitos viram parentes depois.
5. Ponha o homônimo já descartado, com `--tipo "não é"` e o motivo em `--quem`. Ninguém pesquisa duas vezes.
6. **Gente viva não entra.** Criança batizada ou registrada há menos de 110 anos conta como viva, mesmo num papel antigo.

## Passar um documento pela lista

```bash
python3 ferramentas/nomes.py texto ARQUIVO.txt --procurava "quem você buscava"
```

Serve para a transcrição de um papel, um livro inteiro, um índice em tabela (`.tsv`) ou uma pasta. O resultado vem separado:

| Parte | O que fazer |
|---|---|
| Quem você procurava | siga o que estava fazendo |
| **Apareceu sem você procurar** | abra a imagem, veja o papel da pessoa e anote em `ACHADOS-DE-PASSAGEM.md` |
| **Sobrenome da família, primeiro nome fora da lista** | pode ser irmão, tio ou primo que ninguém conhece. Anote também |
| Nome comum | só vale com outro dado: cônjuge, pais, lugar |
| O ano não deixa | é outra pessoa, ou o seu ano está errado |
| Já visto, não é da família | não pesquise de novo |

Só uma imagem, sem texto? Transcreva primeiro e guarde o `.txt` ao lado. Nome solto: `python3 ferramentas/nomes.py quem "Ant.º Embuia" --ano 1890`.

## Achado de passagem

1. Anote na hora: quem, documento, página, link, o que diz.
2. **Não largue o que estava fazendo.** Termine a busca e volte depois.
3. É pista até você abrir a imagem e ter um segundo dado que combine.
4. No fim, conte à pessoa: "procurando o Gaspar, achei a Olívia de madrinha". Leve para a proposta do ramo certo.

## Manter em dia

- Viu o nome escrito de outro jeito? Na hora: `python3 ferramentas/nomes.py anotar "Olívia Imbuia" --forma "Olívia Embuia"`. A forma que apareceu de verdade vale mais que a imaginada.
- **Entrou gente nova na lista? Passe o nome nos papéis antigos:** `python3 ferramentas/nomes.py texto minha-familia --so "Nome Novo"`. O papel lido no mês passado pode ter a resposta.
- Vai procurar num site? `python3 ferramentas/nomes.py formas "Firmina Bem-te-vi"` dá grafias, abreviações, nome de casada e curinga.
- Com `/times`, só quem coordena escreve na lista.
