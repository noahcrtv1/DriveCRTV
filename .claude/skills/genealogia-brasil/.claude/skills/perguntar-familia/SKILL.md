---
name: perguntar-familia
description: Prepara perguntas curtas para o parente mais velho, tias, avós e primos, a partir dos buracos da árvore, e cruza cada resposta com igreja, cartório e jornal. Use quando um ramo travar, antes de festa de família, quando chegar resposta ou áudio de parente, ou em "o que eu pergunto para minha tia?".
argument-hint: "[quem vai responder e de que lado da família]"
---

# Perguntar à família

Para quem: $ARGUMENTS

O arquivo só responde sobre um nome que você já tem. Quem dá o nome é a memória dos mais velhos. Leia `metodos/16-parente-mais-velho.md`.

## 1. Ache quem perguntar

Ninguém foi citado ainda? Pergunte à pessoa: **quem é o mais velho da família com quem dá para conversar?** De que lado é? Mora perto? Prefere visita, telefone ou áudio?

Vale mais de um. Cada lado da família tem o seu, e às vezes quem lembra não é parente: comadre, vizinho, padre.

## 2. Monte as perguntas

Leia o dossiê e veja que nome destravaria mais gente. Escreva de três a cinco, prontas para mandar por mensagem ou áudio (`modelos/PERGUNTAS.md`).

- **Aberta primeiro, sem dar a resposta.** "Como se chamavam os pais da sua mãe?" e não "o pai dela era o José?".
- Irmãos e irmãs dos avós, e os filhos deles.
- Primo por parte de quem? Filho de quem, irmão de quem?
- Como vocês chamavam essa pessoa em casa? O apelido guarda o parentesco.
- Quem teve cargo, farda ou profissão conhecida? Isso leva a jornal e diário oficial.
- Quem mudou de cidade, morreu cedo, casou duas vezes?
- Quem guarda certidão, foto, santinho de missa?

Sugira mostrar a árvore ou uma foto e perguntar quem falta. Um nome puxa outro.

## 3. Trate a resposta

1. Escreva como foi dito, com o "acho", quem disse e o dia. Áudio: `/ler-documento`.
2. É pista forte, não prova. Sem papel, entra como "memória da família".
3. A segunda lembrança contradiz a primeira? Guarde as duas e desenhe cada hipótese.
4. Duas pessoas disseram o mesmo sem combinar? Fica mais forte.
5. Parente vivo citado não vira alvo de busca.

## 4. Cruze no mesmo dia

1. Cada morto citado entra na lista: `python3 ferramentas/nomes.py anotar "NOME"`.
2. Passe os nomes novos pelos papéis já lidos: `python3 ferramentas/nomes.py texto minha-familia --so "NOME"`. O parente pode estar ali há semanas, como testemunha.
3. Para cada lembrança, escolha o papel na tabela de `metodos/16-parente-mais-velho.md` e procure.
4. Anote o resultado ao lado da frase: **confirmado**, **não bate** ou **sem papel ainda**.

## 5. Volte com novidade

Conte ao parente o que apareceu, com a história e a foto do documento, e faça as próximas duas perguntas. Achado puxa lembrança. Quem escreve é a pessoa, ou você com o sim dela para o texto.
