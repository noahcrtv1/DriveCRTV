---
name: organizar
description: Arruma os arquivos da pesquisa. Lê fotos, PDFs, áudios e prints soltos, dá nome certo, põe na pasta certa, faz o índice de quem aparece em cada papel, acha repetidos e mostra o que ainda não foi lido. Use em "organiza meus arquivos", "tenho um monte de foto de documento", "que papéis eu tenho do meu avô?", "arruma essa pasta".
argument-hint: "[pasta ou arquivos; vazio = minha-familia/entrada]"
---

# Organizar arquivos

O que arrumar: $ARGUMENTS

Papel sem nome é papel perdido. Leia `metodos/15-nomes-e-arquivos.md` na primeira vez.

## 1. Veja como está

```bash
python3 ferramentas/arquivos.py ver
```

Mostra o que está esperando em `minha-familia/entrada/`, os repetidos, os que estão fora do índice e os que ainda não têm texto. Se a pessoa apontou outra pasta, liste antes e diga quantos arquivos são. Dali o script só copia: o original fica onde estava.

## 2. Um por um

1. **Abra e leia.** O nome do arquivo não diz o que ele é. Use `/ler-documento`.
2. **Guarde a transcrição** em um `.txt` com o mesmo nome, ao lado da imagem. Sem texto, nenhuma busca enxerga o papel.
3. **Dê nome, pasta e índice de uma vez:**

```bash
python3 ferramentas/arquivos.py guardar "minha-familia/entrada/IMG_2031.jpg" --ano 1871 --tipo casamento --de "Bento Jatobá" --de "Rita Curió" --lugar "Vila do Ipê" --lido imagem --resumo "Diz os pais dos dois noivos"
```

O arquivo vira `1871_casamento_bento-jatoba.jpg`. Ponha em `--de` **todo mundo** que aparece, também padrinhos e testemunhas. Ano incerto: `c1870`. Sem ano: `sem-ano`.

4. **Passe pela lista de nomes** (`/nomes`). Papel guardado em casa costuma ter três ou quatro parentes de uma vez.

Muitos arquivos? Faça em grupos, comece pelos que parecem certidão ou registro, e grave a cada um. Se há agentes, divida por pasta: cada um lê e transcreve os seus, e um só guarda.

## 3. Cuidados

- **Nunca apague.** Repetido, borrado ou "não é da família": mostre a lista e deixe a pessoa decidir.
- Documento de gente viva: guarde só o recorte dos avós, sem CPF.
- Foto de pessoa: anote quem disse quem é quem, e o dia. Sem isso, escreva "não identificado". Não adivinhe pelo rosto.
- Renomeou algo que já estava citado numa proposta? O script avisa onde. Corrija lá.

## 4. No fim

Conte: quantos papéis entraram, de quem são, o melhor achado, quem apareceu de surpresa, o que ficou ilegível e o que está repetido.

"Que papéis eu tenho do Bento?": `python3 ferramentas/arquivos.py achar "Bento Jatobá"`.
