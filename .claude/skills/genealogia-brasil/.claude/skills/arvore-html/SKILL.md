---
name: arvore-html
description: Monta ou atualiza a página da árvore da família, um arquivo HTML que abre com dois cliques e sem internet, com leque, caixas, linha do tempo, mapa, documentos, dúvidas e histórias. Use em "faz a árvore em html", "quero ver a árvore", "atualiza a página", "versão para mandar no grupo da família".
argument-hint: "[o que mudou, ou vazio para montar tudo]"
---

# A árvore em HTML

Pedido: $ARGUMENTS

Leia `ferramentas/arvore/README.md`: ele tem o formato de cada arquivo.

1. **Dados** em `minha-familia/arvore/dados/`: `pessoas.json`, `documentos.json`, `lugares.json`, `historias.json` e `familia.json`. Primeira vez? Copie o formato de `exemplo/arvore/dados/` e troque tudo pelo que está nas propostas e conferidos.
2. **Fotos** dos documentos em `minha-familia/arvore/fotos/`.
3. Cada pessoa leva o nível do passo, por que se acredita nele, o que pesa contra e o que falta. A página mostra a dúvida, não esconde.
4. Nada inventado. Sem dado, `null`.
5. Quem está vivo leva `"vivo": true` e mais nada além do nome.
6. **Monte**:

```bash
python3 ferramentas/arvore/monta.py minha-familia/arvore/dados minha-familia/arvore/fotos minha-familia/arvore/arvore.html
```

7. Leia os avisos e corrija. Abra no navegador e olhe cada visão, no computador e no celular.

**Para mandar a parentes**, monte com `--sem-vivos` e outro nome de arquivo. Mesmo assim, avise: a página tem dados da família e não deve ir para site aberto.
