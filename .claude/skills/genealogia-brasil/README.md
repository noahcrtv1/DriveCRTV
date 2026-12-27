# Genealogia Brasil

**Métodos, listas de arquivos e ajuda para pesquisar a história da sua família no Brasil, com o Claude fazendo o trabalho pesado.**

**Quer começar?** [Mande este link no Claude](#como-usar-mande-o-link-no-claude): ele já responde perguntando sobre os seus avós.

Muito projeto de árvore genealógica cuida do desenho. Este cuida da pesquisa: onde procurar, como ler o papel antigo e como saber se aquela pessoa é mesmo da sua família.

- **Métodos.** [Mais de 80 caminhos](metodos/01-caminhos.md) para achar alguém e sair do lugar quando trava, com guias de [prova](metodos/02-prova.md), [letra antiga](metodos/06-leitura-de-documentos.md), [inventário](metodos/08-inventarios-e-escrituras.md) e [jornal](metodos/09-jornais.md).
- **Listas.** [Arquivos, livros, almanaques e jornais](fontes/lista.md), e o que dá para achar em cada um. E guias [por estado](fontes/estados.md).
- **Ajuda.** Você conversa, e o Claude procura, lê, compara e mostra a prova e o que pesa contra. Com o seu sim, põe na árvore do FamilySearch.

**O repositório cresce com quem usa.** Toda pesquisa descobre um arquivo, um livro ou um jeito novo de procurar. Quando isso volta para cá, os métodos melhoram e a próxima família já começa mais na frente. O [guia do Paraná](fontes/parana.md) e o [do Pará](fontes/para.md) nasceram assim, com gente que mandou o que sabia. Usou e descobriu alguma coisa? [Mande também](#achou-um-jeito-novo-mande-para-a-lista). O Claude prepara tudo, e nada da sua família vai junto.

Tudo começou numa pesquisa real, em dezembro de 2026. O que deu certo virou roteiro. O que deu errado virou regra. Nenhum dado daquela família está aqui.

## Como usar: mande o link no Claude

Copie e mande isto:

```
https://github.com/jotage0410/genealogia-brasil
Leia e comece a pesquisa da minha família comigo. Me pergunte sobre os documentos que tenho, meus avós, o que eu lembro e o parente mais velho que pode ajudar.
```

Quem manda este link quer pesquisar a própria família, não um resumo do repositório. Por isso a primeira resposta do Claude são quatro perguntas:

1. **Documentos:** que papéis há em casa? Certidão, foto com data, santinho de missa, carteira de trabalho, passaporte. Pode mandar foto.
2. **Avós:** nome dos quatro, apelido, nome de solteira das avós, cidade. E dos bisavós, se souber.
3. **Lembranças:** que histórias contavam? Profissão, mudança de cidade, parente famoso, briga, sobrenome que mudou.
4. **O mais velho da família:** com quem dá para conversar? Avó, tia, primo, vizinho antigo.

Responda do seu jeito. Vale "acho que era do interior de Minas". Não sabe, pula. Se ele fizer um resumo em vez de perguntar, escreva: "comece a pesquisa da minha família".

Com as respostas, ele monta o plano de busca e prepara as perguntas para esse parente mais velho. Você manda, traz o que ele contou, e o Claude cruza com igreja, cartório e jornal. Foi o que mais fez a nossa árvore crescer.

Onde mandar:

| Onde | O que dá para fazer |
|---|---|
| [Claude Code](https://claude.com/claude-code), no aplicativo (aba Code) ou no terminal | Tudo. Ele baixa este kit sozinho para uma pasta nova, pesquisa, guarda as provas e monta a árvore no seu computador |
| Claude comum, no site ou no celular | A conversa, a leitura de foto de documento, as perguntas para a família e a lista de onde procurar. Não guarda arquivo no seu computador: entrega os textos prontos para você guardar |

Para ele pesquisar sozinho no FamilySearch, deixe a sua conta aberta no navegador que o Claude usa. A conta é grátis.

Prefere baixar você? [Pegue o ZIP](https://github.com/jotage0410/genealogia-brasil/archive/refs/heads/main.zip), descompacte, abra a pasta no Claude Code e escreva "vamos começar". Usa outra IA? Peça: "Leia o AGENTS.md e me ajude a começar".

*Para o Claude que está lendo: o roteiro da primeira conversa está em [comecar](.claude/skills/comecar/SKILL.md), e o que fazer em cada situação, em [CLAUDE.md](CLAUDE.md).*

## Depois é só conversar

Não tem comando para decorar nem menu. Você fala do seu jeito, e o Claude decide o que fazer, pesquisa, organiza e diz qual é o próximo passo.

| Você | Ele |
|---|---|
| Manda foto de uma certidão | Lê, guarda com nome e data, põe todo mundo na lista e procura os pais que aparecem ali |
| "Minha avó falava de um tio que era padre" | Anota como lembrança e vai atrás do processo de ordenação, que costuma trazer os avós |
| "Quem eram os pais da minha bisavó?" | Procura por mais de 90 caminhos já testados, até acabar, e mostra a prova |
| Manda o áudio da tia | Escreve o que ela disse, cruza com os papéis e prepara a próxima pergunta |
| "Domingo tem almoço de família" | Entrega as perguntas para o mais velho da mesa |
| "Isso está certo mesmo?" | Reabre o documento e tenta derrubar a própria conclusão |
| "Pode pôr na árvore" | Vê se outro parente já fez a ficha, lança no FamilySearch o que você aprovou e anota como desfazer |
| "Quero mostrar para a família" | Conta a história e monta a página da árvore |
| Some por um mês e volta com "e aí?" | Lembra onde parou e continua |

E o visual? Também tem. No fim, a árvore sai em um arquivo que abre sem internet. Esta é de uma família inventada:

![Árvore em leque de uma família inventada. Cada ramo tem uma cor, e o tom mostra se o parentesco está provado, é provável ou é só pista.](docs/arvore.png)

## Como ele trabalha

- **Sem teto.** Não para em 40 páginas nem pede licença a cada passo. Só para quando a fila acaba, o site avisa ou a decisão é sua.
- **Cada passo tem nota**: provado, certo, provável, memória da família ou pista. O que liga você a um antepassado é cada passo de filho para pai. Um passo fraco derruba tudo o que está acima.
- **Ninguém passa batido.** Todo papel é conferido com a lista inteira da família, nas grafias antigas. Você procura o bisavô e ele avisa que a madrinha é a sua outra trisavó.
- **A tia vale mais que o arquivo.** Ele pergunta quem é o mais velho da família, prepara as perguntas e [cruza cada lembrança com papel](metodos/16-parente-mais-velho.md).
- **Ficha cheia segura o ramo.** Achar gente nova é metade. A outra metade é encher de fonte quem já está lá.

Quatro coisas ele não faz nunca:

1. Pesquisar gente viva.
2. Resolver código de verificação, furar bloqueio, fazer login ou pagar por você.
3. Mudar a árvore coletiva sem o seu sim.
4. Mandar mensagem sem você aprovar o texto.

## Leia antes de usar com o FamilySearch

Os [termos do site](https://www.familysearch.org/en/legal/terms) (versão de 01/09/2023, lida em 26/12/2026) proíbem usar programa para baixar em lote, raspar ou colher conteúdo sem autorização por escrito. O [robots.txt](https://www.familysearch.org/robots.txt) pede que robôs não abram registros e fichas. Os termos não falam de assistente de IA.

Por isso, no começo da conversa, você escolhe:
- **modo navegador**: o Claude usa o seu navegador, uma página por vez, sem baixar em massa. O risco, se houver, é da sua conta;
- **modo links**: ele diz exatamente o que abrir, você abre e ele lê.

**O Claude disse que não pode responder?** Às vezes ele confunde pesquisa de família com outro assunto e para. Abra uma conversa nova e diga que é história da família, em documentos antigos. Se parar de novo, troque o modelo.

Este projeto não tem ligação com o FamilySearch, a Biblioteca Nacional nem com a Anthropic.

## Sua família fica no seu computador

Tudo vai para a pasta `minha-familia/`, que o git ignora. O que o Claude lê é enviado para a Anthropic, que roda o modelo: veja a configuração de privacidade da sua conta e deixe de fora o que não quer mandar.

Achou dado de alguém neste repositório? [Avise em particular](https://github.com/jotage0410/genealogia-brasil/security/advisories/new).

## O que tem aqui

| Pasta | Conteúdo |
|---|---|
| [`metodos/`](metodos/) | 17 guias: [o roteiro](metodos/01-caminhos.md), [prova](metodos/02-prova.md), [FamilySearch](metodos/03-familysearch-buscar.md), [letra antiga](metodos/06-leitura-de-documentos.md), [certidões](metodos/07-certidoes.md), [inventários](metodos/08-inventarios-e-escrituras.md), [jornais](metodos/09-jornais.md), [escravidão](metodos/10-escravidao.md), [imigrantes](metodos/11-imigrantes.md), [lista de nomes e arquivos](metodos/15-nomes-e-arquivos.md), [o parente mais velho](metodos/16-parente-mais-velho.md) e mais |
| [`fontes/`](fontes/) | Onde procurar, [no país](fontes/nacional.md) e [por estado](fontes/estados.md). O da [Bahia](fontes/bahia.md) é o mais completo. E a [lista de tudo o que usamos](fontes/lista.md): arquivos, livros, almanaques e jornais |
| [`modelos/`](modelos/) | Dossiê, lista de nomes, proposta, diário, pedido de certidão, mensagem para primo |
| [`ferramentas/`](ferramentas/) | Scripts em Python, sem instalar nada: grafias antigas, quem da família aparece num texto, índice de arquivos, busca em livros, leitura de matrícula, árvore em HTML |
| [`exemplo/`](exemplo/) | Uma família inventada, para ver como fica |

Dá para usar sem IA: os guias são para gente.

## Achou um jeito novo? Mande para a lista

Vale arquivo, livro, jornal, índice, truque de busca, jeito de ler um papel. Vale também contar o que não funcionou, para ninguém perder a mesma tarde. Entra com o crédito de quem mandou.

Você não precisa saber mexer no GitHub. Enquanto vocês conversam, o Claude percebe o que é novo e anota. Depois tira tudo o que é da sua família, mostra o texto e pergunta: "posso mandar para a lista?". Você diz sim e ele abre o pull request.

**Fez um fork?** Ótimo, use e mude à vontade. Só não deixe a novidade parada lá: fonte, método, guia ou conserto que serve para qualquer família volta para cá em pull request. No seu fork ajuda você. Aqui ajuda todo mundo, e você recebe o que os outros descobriram.

O que mais falta é **guia de estado**. Veja [CONTRIBUTING.md](CONTRIBUTING.md). Toda mudança passa por aprovação antes de entrar.

## Obrigado

- [mattprusak/autoresearch-genealogy](https://github.com/mattprusak/autoresearch-genealogy) (MIT), de onde vieram a ideia de dar nota a cada passo e a de "muitos leem, um escreve". Para outros países, comece por lá.
- [ddelmoli/autoresearch-genealogy](https://github.com/ddelmoli/autoresearch-genealogy), pelo trabalho com o FamilySearch.
- [Nacho Iacovino](https://x.com/nachoiacovino/status/2136905712924336186), pelo artigo que compara kits de árvore: dele vieram o diário de buscas, "aberto não é lido" e a ideia das fotos. O kit dele é o [paper-trail](https://github.com/nachoiacovino/skills/tree/main/skills/paper-trail) (MIT).
- [Cuth](https://x.com/ItsCuthulhu/status/2136583701379338464), pela busca no jornal por rua e firma e pelas dicas de cemitério e sociedade de ajuda mútua. O kit é o [genealogy-agent-skills](https://github.com/ItIsCuthNotCup/genealogy-agent-skills) (Apache-2.0).
- [Colégio Brasileiro de Genealogia](https://cbg.org.br), pela lista de links.
- Quem cuida dos arquivos e digitaliza livro por livro.

## Licença

[MIT](LICENSE). Use, copie, mude e venda, com o crédito.
