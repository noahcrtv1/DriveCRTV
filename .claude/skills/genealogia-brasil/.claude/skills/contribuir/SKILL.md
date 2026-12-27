---
name: contribuir
description: Manda para o repositório público os métodos, arquivos, livros, jornais e fontes novas que esta pesquisa descobriu. Junta, compara com a lista, tira dado de família, mostra o texto e, com o sim, abre o pull request. Use em "manda isso para o repositório", "contribuir", "abre um PR com o que a gente achou", e, por conta própria, sempre que a pesquisa descobrir algo que ainda não está na lista: anote na hora e pergunte se pode mandar em uma pausa boa da conversa. Use também quando a pessoa trabalha num fork e melhorou algo que serve a todos.
argument-hint: "[o que mandar, ou vazio para tudo o que é novo]"
---

# Mandar o que você descobriu

O que mandar: $ARGUMENTS

A lista cresce com o que cada família descobre. O que sai daqui é o **caminho**, nunca a família.

## 1. Junte
1. Leia `minha-familia/PARA-O-REPOSITORIO.md` e `minha-familia/FONTES-NOVAS.md`, a parte "Dicas" das propostas e o que foi feito nesta conversa.
2. Fonte, livro, jornal, índice ou método que serviu e não está em `fontes/` nem em `metodos/` ganha ficha em `PARA-O-REPOSITORIO.md`. Entra também o que **não** serviu, com o motivo, e endereço que mudou.
3. Rode:

```bash
python3 ferramentas/novidades.py
```

Ele diz o que falta preencher, o que já existe no repositório e se escapou nome da família.

## 2. Limpe
- Sem nome, sobrenome, código de ficha, link de registro, foto, matrícula, endereço de casa, nem história que só uma família tem. Vale para morto também.
- Página ou folha onde está o seu parente não entra. Entra o livro.
- Exemplo é inventado, com árvore e passarinho: Bento Jatobá, Rita Curió.
- Diga a verdade sobre o teste: pesquisei, só vi trecho, só li que existe.

## 3. Explique: toda sugestão vai com descrição
Quem lê não viu a conversa de vocês. **Título sozinho não vale**, nem em pull request, nem em issue. Escreva em frases curtas, nesta ordem:

1. **O que é**, em uma frase que qualquer pessoa entende.
2. **Para que serve:** que problema resolve e em que hora da pesquisa.
3. **Como fazer:** passo a passo, com o endereço e o nome exato do botão ou do campo.
4. **Exemplo** inventado, do começo ao fim.
5. **O que testei:** o que procurei, o que voltou e o dia. Não testou? Diga "não testei".
6. **Quando engana:** onde falha, o que não cobre, o que parece zero e não é.

Fonte leva também o lugar e os anos que cobre, se é grátis e se pede código. Correção: o que estava errado, o certo e de onde veio.

| Não basta | Explica |
|---|---|
| "Método: procurar o irmão pelo padrinho" | "Acha irmão quando o índice não traz os pais. Anote os dois padrinhos do batismo que você já tem, busque o nome deles no mesmo livro, dez anos para cada lado, e compare os pais de cada criança. Testei em dois livros em 26/12/2026: veio um irmão em cada. Engana quando o padrinho é padre ou gente importante, que batizava a cidade inteira." |

Antes de mostrar à pessoa, releia só a descrição. Alguém que nunca viu isso conseguiria repetir amanhã, sem perguntar nada? Se não, falta um passo.

## 4. Ponha no lugar certo

| Novidade | Onde entra |
|---|---|
| Arquivo ou base de um estado | `fontes/ESTADO.md`. Não existe? Copie `fontes/MODELO-ESTADO.md` e ligue em `fontes/estados.md` |
| Fonte do país todo | `fontes/nacional.md` |
| Livro, tese, almanaque, jornal, índice | `fontes/lista.md`, na seção dele ou em "Acrescentadas por quem usa" |
| Jeito novo de procurar | `metodos/01-caminhos.md`, no fim, com o próximo número |
| Jeito novo de ler, provar ou organizar | o guia do assunto, em `metodos/` |
| Comando ou script melhor | `.claude/skills/` ou `ferramentas/`, com teste |

Já existe? Complete a linha. Não repita.

## 5. Peça o sim
Mostre à pessoa, em uma tela: o que vai e o texto exato. Diga que é público, que não vai nada da família dela, e que sai com o nome da conta dela do GitHub. Pergunte: **posso mandar?** Ela não precisa saber o que é pull request.

Sem o sim, fica guardado como **nova** e você não insiste nesta conversa.

## 6. Abra o pull request
Trabalhe em uma cópia limpa, fora da pasta da pesquisa. Assim nada de `minha-familia/` vai junto.

1. Confira se há `git` e `gh`, e se a conta está aberta (`gh auth status`). O login é a pessoa que faz.
2. `gh repo fork jotage0410/genealogia-brasil --clone`, em uma pasta nova. Quem mantém o projeto clona direto.
   **Já trabalha num fork?** Use o fork dela, com um ramo tirado da `main` daqui, para o que é só dela não ir junto: `git fetch https://github.com/jotage0410/genealogia-brasil main`, depois `git switch -c RAMO FETCH_HEAD`. A mudança já está salva no fork? Traga só os commits que servem a todos, com `git cherry-pick`.
3. Crie um ramo e faça só as mudanças aprovadas. Um assunto por pull request.
4. Use no commit o e-mail privado do GitHub (`NUMERO+USUARIO@users.noreply.github.com`), só nessa cópia.
5. Confira, nesta ordem:

```bash
python3 ferramentas/confere.py
```

```bash
python3 -m unittest discover -s testes -p "teste_*.py"
```

E, da pasta da pesquisa, passe os arquivos mudados pela lista da família: `python3 ferramentas/novidades.py texto CAMINHO-DA-COPIA/fontes/lista.md`.

6. Escreva a descrição em um arquivo, com o modelo de pull request e tudo o que está no passo 3, e mande para cá, não para o fork: `gh pr create -R jotage0410/genealogia-brasil --base main --head USUARIO:RAMO --title "TÍTULO" --body-file ARQUIVO`.
7. **Abra o que mandou e veja se o texto chegou:** `gh pr view NUMERO -R jotage0410/genealogia-brasil --json title,body`. Veio vazio ou cortado? Arrume na hora, com `gh pr edit NUMERO -R jotage0410/genealogia-brasil --body-file ARQUIVO`.
8. Dê o link à pessoa e marque: `python3 ferramentas/novidades.py mandada "TÍTULO" --link LINK`.

**É só uma ideia, sem arquivo para mudar?** Vai como issue, com a mesma descrição: `gh issue create -R jotage0410/genealogia-brasil --title "Método: TÍTULO" --body-file ARQUIVO`. Por esse caminho o formulário do site não aparece e o GitHub aceita texto vazio. Por isso confira depois: `gh issue view NUMERO -R jotage0410/genealogia-brasil --json title,body`.

**Sem git, sem conta aberta ou só na conversa?** Não peça para ela instalar nada. Monte um link com o formulário já preenchido, e ela só entra na conta e clica em enviar:

- fonte, livro ou jornal: `https://github.com/jotage0410/genealogia-brasil/issues/new?template=1-fonte.yml&title=TÍTULO&endereco=...&serve=...&cobre=...&como=...&resultado=...`
- método: `https://github.com/jotage0410/genealogia-brasil/issues/new?template=2-metodo.yml&title=TÍTULO&serve=...&metodo=...&exemplo=...&resultado=...&quando=...`

Preencha todos os campos. O texto vai codificado para endereço e sem dado de ninguém.

Junto com o link, mostre a descrição inteira na conversa e avise: "se abrir em branco, só com o título, cole este texto antes de enviar". Depois que ela enviar, abra a issue e veja se o texto chegou. Marque a ficha como mandada com o link da issue. Quem mantém o projeto passa para a lista.

Quem mantém o projeto aprova. Pode demorar uns dias.
