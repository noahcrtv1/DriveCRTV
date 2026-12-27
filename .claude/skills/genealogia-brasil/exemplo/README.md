# Uma família inventada

Clara Sabiá Jequitibá não existe. Os papéis dela também não. Servem para mostrar como fica cada coisa.

## A árvore em HTML

```bash
python3 ferramentas/arvore/monta.py exemplo/arvore/dados exemplo/arvore/fotos minha-familia/exemplo.html
```

Abra `minha-familia/exemplo.html` com dois cliques. (Crie a pasta `minha-familia` antes, se ainda não existe.)

## Quem aparece sem ser procurado

Clara foi atrás do casamento de Gaspar Jatobá. O papel, inventado, dizia:

> recebi em matrimonio a Gaspar Jatubá, natural de Guimarães, e Carolina de tal, filha de Thomé Cambuci. Foram testemunhas M.el Jiquitibá, casado, e Ign.co Gequitibá.

A lista de nomes mostrou mais do que ela procurava:

> **Apareceu sem procurar:** Manuel Jequitibá, de outro lado da família, e o pai dele, Inácio. As duas famílias já se conheciam uma geração antes do casamento que as juntou.
>
> **Sobrenome da família, primeiro nome fora da lista:** Tomé Cambuci. Deve ser o pai de Carolina, que faltava na árvore.

Para montar a lista do exemplo:

```bash
python3 ferramentas/nomes.py montar exemplo/arvore/dados --lista minha-familia/exemplo-nomes.csv
```

## Como um passo é escrito na proposta

> ### 1. Bento Jatobá para Simão Jatobá
> - Nível: **provado**
> - Registro: casamento, Vila do Ipê, 12/02/1871, livro 4, folha 33
> - Palavras exatas: "Bento Jatobá, filho legitimo de Simão Jatobá e Rita Curió, natural desta fregª"
> - Papel de cada pessoa: Bento, noivo; Simão e Rita, pais do noivo; Tomé Imbuia, testemunha
> - Lido em: imagem
> - Pesa contra: havia outro Simão Jatobá na vila vizinha, mas ele aparece solteiro em 1869

## Como uma pista é escrita

> ### 2. Simão Jatobá para Lourenço Jatobá
> - Nível: **pista**. Não entra na árvore
> - O que aponta: mesmo sobrenome raro, mesma vila, idade que combina
> - Pesa contra: nenhum papel diz quem era o pai de Simão. Lourenço também teve um irmão com filhos na vila
> - O que decide: o inventário de Lourenço, 1858, que deve listar os filhos. Só índice até agora

## Uma busca sem resultado também se anota

> Batismo de Rita Curió, Vila do Ipê, 1845 a 1852. Grafias: Curió, Curiô, Corió, Curio. Controle: o batismo do irmão dela, de 1849, voltou. **Conclusão:** o livro foi lido e ela não está nele. Próximo: vila vizinha.
