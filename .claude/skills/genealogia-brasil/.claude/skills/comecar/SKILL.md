---
name: comecar
description: Primeiro passo da pesquisa de família. Já começa perguntando sobre documentos, avós, lembranças e quem é o parente mais velho; depois cria a pasta minha-familia, faz o retrato da árvore no FamilySearch e monta o plano. Use em "me ajuda a começar", "quero montar minha árvore", "pesquisa minha família", quando a pessoa só mandar o link deste repositório, ou sempre que a pasta minha-familia ainda não existir.
argument-hint: "[nomes que você já sabe, ou o link da sua árvore]"
---

# Começar

O que a pessoa já contou: $ARGUMENTS

Já existe `minha-familia/DOSSIE.md`? Leia e continue de onde parou. O resto deste texto é para a primeira vez.

## 1. A primeira resposta já é pergunta

Ela mandou o link, ou disse "vamos começar". Não resuma o repositório, não fale de comandos nem de pastas e não peça para ela instalar nada antes. Diga em uma linha o que vocês vão fazer e pergunte, mais ou menos assim:

> Vamos montar a história da sua família juntos. Me conta o que souber, do jeito que lembrar. Não sabe, pula:
>
> 1. **Documentos.** Que papéis há em casa? Certidão, foto com data, santinho de missa, carteira de trabalho, passaporte. Pode mandar foto.
> 2. **Avós.** Como se chamam os quatro? Apelido, nome de solteira das avós e a cidade de cada um. E os bisavós, se souber.
> 3. **Lembranças.** Que histórias contavam? Profissão, mudança de cidade, parente importante, sobrenome que mudou.
> 4. **O mais velho da família.** Quem é a pessoa mais velha com quem dá para conversar? Avó, tia, primo, até vizinho antigo.

Se ela já respondeu alguma na primeira mensagem, não pergunte de novo.

Aceite resposta pela metade. Escreva como foi dito, com o "acho", quem disse e o dia.

## 2. Segunda volta, curta

Só o que faltou e muda a busca:

- Cidade e época de cada um. "Interior de Minas, uns 1920" já serve.
- Quem está vivo.
- Quem da família já mexe com árvore, e se ela tem conta no FamilySearch.
- Alguém de quem a família **não** quer mexer. Vai para o dossiê como "fora por escolha da família" e ninguém pesquisa.

## 3. Chame o parente mais velho

Não deixe para depois. Livro de igreja espera mais cem anos; a memória, não.

- **Há alguém?** Pergunte de que lado é, como ela costuma falar com essa pessoa (visita, telefone, áudio) e entregue já as três a cinco perguntas, com `/perguntar-familia`. As perguntas saem dos buracos do que ela acabou de contar.
- **Não há, ou não dá para falar?** Pergunte por primo da mãe ou do pai, comadre, vizinho antigo, padre da paróquia. E por quem guarda as fotos.
- Quando a resposta chegar, cada nome, profissão e cidade vira uma busca. A tabela de `metodos/16-parente-mais-velho.md` diz onde cruzar.

Não espere a resposta para trabalhar. Siga com o que já tem.

## 4. Prepare a pasta

Você consegue gravar arquivo? Se está só com o link, baixe o repositório para uma pasta nova (`git clone`, ou o ZIP) e trabalhe de lá. Crie `minha-familia/` e copie para lá tudo de `modelos/`, menos o README. Crie também `entrada/`, `propostas/`, `evidencias/`, `dados/`, `livros/`, `fotos/` e `audios/` dentro dela.

Grave as respostas em `minha-familia/DOSSIE.md` **antes de responder**, e cada pessoa morta na lista: `python3 ferramentas/nomes.py anotar "NOME"`.

Não consegue gravar? Trabalhe na conversa. No fim de cada parte, entregue o dossiê em um bloco para ela copiar, e diga que no Claude Code ele fica guardado no computador.

A pessoa tem fotos de documento, certidões ou áudios? Ela pode mandar na conversa ou soltar tudo em `minha-familia/entrada/`. Separar, dar nome e guardar é com você (roteiro `organizar`).

## 5. Combine como vai ser no FamilySearch

Explique em poucas linhas e deixe a pessoa escolher:

- **Modo navegador.** Você usa o navegador dela, com a conta dela aberta, lê uma página por vez e trabalha sozinho. Foi assim que este kit nasceu. O aviso: os termos do FamilySearch proíbem usar programa para baixar em lote ou coletar conteúdo sem autorização, e o `robots.txt` do site pede que robôs não abram registros e fichas. Os termos não falam de assistente de IA. O risco, se houver, é da conta dela.
- **Modo links.** Você entrega a lista do que abrir, com nome, ano, livro e grafias. Ela abre, salva a imagem em `minha-familia/evidencias/` e você lê.

Anote a escolha no dossiê. Não pergunte de novo.

Nos dois modos: a pessoa faz o login, você nunca pede senha, nunca baixa em massa e nunca resolve código de verificação.

## 6. Tire o retrato da árvore

Se ela já tem árvore, leia inteira: nome, datas, lugar, código da ficha, número de fontes e quem criou. Se não tem, monte com o que ela contou.

Depois procure o que está estranho:
- passo de filho para pai sem nenhuma fonte;
- conta impossível (pai nascido depois do filho, mãe com 10 anos);
- fonte de outro país ou de outra cidade;
- ficha que foi unida por um desconhecido;
- casal repetido.

**Faça a lista de nomes agora**, com `/nomes`: todos os mortos da árvore e da conversa, com cônjuge, pais, anos e apelido. É ela que vai avisar quando um parente aparecer num papel aberto por outro motivo.

## 7. Mostre o plano

Em uma tela, sem jargão:
- o que já está firme;
- os três pontos mais fracos perto dela (avós e bisavós vêm antes de 1700);
- por onde você vai começar e por quê;
- as perguntas para o parente mais velho, prontas para mandar.

Depois **comece**, sem esperar ordem: um ramo, com o roteiro `pesquisar-ramo`; vários com nome e lugar, com o `times`. Daí em diante, siga a tabela "O que fazer em cada situação" do CLAUDE.md.
