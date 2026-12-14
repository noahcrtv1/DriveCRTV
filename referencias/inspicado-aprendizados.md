# Inspicado — o que o site ensina (lido em 14/12/2026)

O Inspicado (inspicado.com) é uma biblioteca de referências de design: telas de apps, fluxos (passo a passo), sites e anúncios UGC de criadores. Tem servidor MCP e skill para agentes (github.com/inspicado/skills). O conteúdo que ensina está no blog (6 artigos).

## 1. Comece com uma referência, não com tela em branco
- Pergunte de cada tela: o que ajuda a pessoa a fazer? O que veio antes? O que vem depois?
- Teste: "se esta tela sumisse, o que o usuário perderia?"
- Compare o mesmo momento em vários apps: ação principal óbvia? texto responde a uma dúvida real? estado vazio ajuda a começar? erro permite se recuperar sem adivinhar?
- Transforme observações em um brief: momento, objetivo, ação principal, perguntas do usuário.
- Teste com conteúdo real, tela pequena, teclado, e estados de carregamento/vazio/erro.

## 2. Siga o fluxo antes de copiar a tela
- Uma tela isolada perde o contexto que justifica as decisões dela.
- Dê a cada passo uma função em uma frase ("Escolher um objetivo", e não "layout limpo").
- Mapa: Passo | O que a pessoa faz | O que a próxima tela precisa.
- Siga as saídas (Pular, Voltar, "depois"). Resposta obrigatória precisa de motivo; recusar permissão não pode travar tudo.
- Compare uma decisão de cada vez (quando pede conta, como explica permissão, onde mostra o 1º resultado). Notas ligadas à decisão.

## 3. Estados vazios com algo útil para fazer
- Explique o que fica ali, com as palavras do produto ("Suas referências aparecem aqui").
- Ofereça uma ação que dá para concluir (Criar / ir explorar / explicar o que se espera).
- Exemplos rotulados como exemplos. Diferencie: coleção nova → criar/achar 1º item; filtro sem resultado → limpar filtro; falha → tentar de novo mantendo contexto.
- Teste o momento após a 1ª ação e depois de apagar o item.

## 4. Onboarding (ChatGPT, Duolingo, Goodnotes)
- ChatGPT: login com motivo + opção Pular. Peça login quando ele desbloqueia algo concreto, com o motivo ao lado.
- Duolingo: a 1ª resposta molda as próximas perguntas; barra de progresso. Só pergunte agora o que muda algo agora.
- Goodnotes: mantém a escolha anterior visível com "Alterar". Teste mudar respostas e o que deve resetar.
- Exercício: para os 3 primeiros passos, liste decisão, o que muda, e o que acontece se pular/voltar.

## 5. Paywall (Goodnotes, Suno, Speak)
- Goodnotes: plano selecionado em card grande com prévia do benefício; diferencie "recomendado" de "selecionado"; botão nomeia o plano.
- Suno: período de cobrança (mensal/anual) separado do nível do plano; diferenças em limites tangíveis. Cuidado: total anual precisa ser mais visível que o "equivalente mensal".
- Speak: botão repete custo hoje (trial) e preço de renovação; precisa ficar correto em todo estado.
- Revisão de 5 min: ache o que o plano adiciona; diga em voz alta quanto paga agora, quando e quanto na próxima cobrança; troque plano/período e repita; ache fechar e restaurar compra.

## 6. Anúncios UGC: assista uma vez antes de anotar
- 1ª vez sem pausar: entendeu problema, produto e motivo?
- Separe fala de imagem (mesma frase pode ter abordagens visuais diferentes).
- Marque a 1ª prova: ação visível + resultado compreensível.
- Notas: Abertura / Demonstração / Resultado / Final (CTA).
- Ritmo concreto: "mostre o resultado antes da 2ª explicação", não "deixa mais rápido". Confira em tamanho de celular.
- Views medem atenção, não vendas/instalações.
- Próximo rascunho: mantém o problema, muda a situação, grava demo do seu produto, vê se alguém entende sem explicação.
