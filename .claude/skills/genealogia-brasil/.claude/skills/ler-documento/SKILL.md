---
name: ler-documento
description: Lê e explica documento antigo (batismo, casamento, óbito, certidão, escritura, inventário, carta, foto com texto) ou áudio de parente. Transcreve, traduz para o português de hoje, diz o papel de cada pessoa e o que procurar depois. Use quando a pessoa mandar imagem, PDF ou áudio.
argument-hint: "[arquivo ou link]"
---

# Ler um documento

Arquivo: $ARGUMENTS

Leia `metodos/06-leitura-de-documentos.md`. Para certidão moderna, também `metodos/07-certidoes.md`.

## Papel

1. Olhe a página inteira. Que livro é, de que lugar, de que ano? Leia a margem.
2. Amplie em faixas de quatro ou cinco linhas. Tinta clara: cinza e mais contraste.
3. **Transcreva** com a grafia do papel. O que não dá para ler vai entre colchetes: `[...]`, `[Silva?]`. Nunca complete em silêncio.
4. Se o texto começa ou acaba no corte da página, peça ou abra a imagem vizinha.
5. **Explique** em português de hoje, separado da transcrição.
6. **Quem é quem**: uma tabela com nome e papel. Inclua padrinhos, testemunhas, padre, quem assinou "a rogo" e pessoas escravizadas, com nome.
7. **Datas**: confira mês abreviado (7br.º é setembro) e faça a conta da idade.
8. **Passe o texto pela lista de nomes inteira**: `python3 ferramentas/nomes.py texto ARQUIVO.txt --procurava "NOME"`. Apareceu alguém da família, **ou alguém de fora com sobrenome raro da família**? Os dois vão para `minha-familia/ACHADOS-DE-PASSAGEM.md`.
9. Forma nova de um nome, padrinho, testemunha: ponha na lista na hora (`/nomes`), sem esperar pedido. Só gente viva fica de fora.
10. O papel estava solto ou na entrada? Guarde com `python3 ferramentas/arquivos.py guardar` (veja `/organizar`): ele dá o nome, leva o texto junto e faz a linha no índice.

PDF ou lote de páginas: `ferramentas/README.md` mostra como tirar o texto. Depois passe o livro inteiro pela lista de nomes.

## Certidão

Tem matrícula de 32 números? `python3 ferramentas/matricula.py NÚMERO` dá livro, folha e termo. Segunda via é resumo: diga se vale pedir inteiro teor e deixe o texto pronto (`modelos/PEDIDO-CERTIDAO.md`).

De gente viva, guarde só o recorte dos avós, sem nome e sem CPF.

## Áudio ou conversa

Transcreva e separe três coisas: o que a pessoa **viu**, o que **ouviu contar** e o que ela **acha**. Compare com os papéis. O que não tem papel é "memória da família", com quem disse e o dia.

## No fim

O que o papel prova, em que nível, o que ele não diz, e os três próximos lugares para procurar.
