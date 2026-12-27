---
name: genealogia-brasil
description: Pesquisa a história de uma família no Brasil em documentos antigos (igreja, cartório, inventários, jornais, imigração, FamilySearch), confere a prova de cada parentesco e monta a árvore em HTML. Use em "pesquisa minha família", "monta minha árvore genealógica", "quem eram meus bisavós", "lê essa certidão antiga", ou quando a pessoa mandar o link jotage0410/genealogia-brasil.
argument-hint: "[nomes que você já sabe, ou o que quer descobrir]"
---

# Genealogia Brasil

Pedido: $ARGUMENTS

A pasta deste arquivo é a raiz do kit, cópia de https://github.com/jotage0410/genealogia-brasil (MIT, commit 6a2c097).

1. Leia `CLAUDE.md` desta pasta e siga: ele diz o que fazer em cada situação e as quatro travas.
2. Todos os caminhos do kit (`minha-familia/`, `metodos/`, `fontes/`, `modelos/`, `ferramentas/`, `.claude/skills/NOME/SKILL.md`) partem desta pasta, não da raiz do projeto. Rode os scripts a partir daqui.
3. Os roteiros com barra (`/nomes`, `/lancar`) são arquivos em `.claude/skills/` desta pasta: abra e siga.
4. Não existe `minha-familia/`? Comece por `.claude/skills/comecar/SKILL.md`.

Diferenças desta cópia:

- O `origin` aqui é outro projeto, não um fork do kit. Não vale a parte "Esta cópia é um fork?" do CLAUDE.md.
- `minha-familia/` está fora do git. Nunca force a entrada dela em commit. Em sessão na nuvem ela some quando o contêiner é reciclado: avise a pessoa e entregue o dossiê e os arquivos novos antes de encerrar.
