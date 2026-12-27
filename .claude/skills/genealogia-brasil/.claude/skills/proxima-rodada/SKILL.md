---
name: proxima-rodada
description: Olha tudo o que já foi feito e diz o que vale fazer agora, o que a pessoa precisa abrir ou pedir, e o que esfriou. Use em "e agora?", "o que falta?", "continua", "onde paramos".
argument-hint: "[ramo, ou vazio para a árvore toda]"
---

# Próxima rodada

Escopo: $ARGUMENTS

1. Leia `DOSSIE.md`, as propostas, `CONFERIDOS.md`, `PENDENTE-DE-OK.md`, `LANCAMENTOS.md`, `FONTES-NOVAS.md` e `ACHADOS-DE-PASSAGEM.md` em `minha-familia/`. Rode `python3 ferramentas/arquivos.py ver`: há papel na entrada que ninguém leu? E `python3 ferramentas/buscas.py faltando`: que livro ficou pela metade?
2. Ache o **passo fraco com mais gente pendurada**. Um passo provável entre a avó e o bisavô vale mais que um trisavô novo. É dica de por onde ir, não trava: provável continua valendo, e o resto do ramo segue.
3. Reabra os descartados: algum dado novo muda a conta?
4. Passe os nomes novos pelos papéis antigos: `python3 ferramentas/nomes.py texto minha-familia --so "NOME"`. Achado de passagem que está em "ver" é trabalho quase pronto.
5. Veja que linhas de `metodos/01-caminhos.md` ainda não foram feitas em cada ramo.

Responda em uma tela:

- **Eu faço agora**: até três, em ordem, com o motivo. Comece pela primeira se a pessoa disse "continua".
- **Você abre**: códigos, imagens em centro FamilySearch, com endereço e o que procurar.
- **Você pergunta**: duas ou três perguntas para o parente mais velho de cada lado. Diga quem ainda não foi ouvido.
- **Você pede**: certidão ou processo, com livro e folha, e quanto custa se souber.
- **Espera o seu sim**: quantos itens em `PENDENTE-DE-OK.md`.
- **Dá para dividir**: o que `python3 ferramentas/novidades.py` mostra como novo. Pergunte se pode mandar (roteiro `contribuir`).
