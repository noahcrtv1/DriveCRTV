# Certidões e cartório

## Quando começou
O registro civil passou a valer em todo o país em **1º de janeiro de 1889** ([Decreto 10.044, de 1888](https://www2.camara.leg.br/legin/fed/decret/1824-1899/decreto-10044-22-setembro-1888-542833-publicacaooriginal-52347-pe.html)). Algumas cidades têm livros antes disso, por causa do [regulamento de 1874](https://legis.senado.leg.br/norma/566340/publicacao/15778226). Antes, o papel é o da igreja.

Muita gente nasceu e só foi registrada décadas depois. Registro tardio erra mais: veja a data em que foi feito e quem declarou.

## Breve relato ou inteiro teor
- **Breve relato** é o resumo que vem na segunda via.
- **Inteiro teor** copia tudo o que está no livro, inclusive quem declarou e o que foi anotado depois. É a que serve para genealogia.

Quando um avô não bate entre dois irmãos, peça o inteiro teor dos dois antes de mexer na árvore.

## Quem pode pedir
Regra nacional: [Provimento 149/2023 do CNJ](https://atos.cnj.jus.br/atos/detalhar/5243), artigos 113 a 119, lido em 26/12/2026.

| Certidão | Regra |
|---|---|
| Breve relato, qualquer uma | Qualquer pessoa, sem dizer por quê |
| Óbito, inclusive inteiro teor | Qualquer pessoa, sem requerimento |
| Nascimento e casamento em inteiro teor | Requerimento assinado, com motivo, parentesco e se a pessoa é falecida |
| Inteiro teor com dado sensível, de pessoa falecida | Parente em linha reta (filho, neto, bisneto) pede sem juiz |
| Inteiro teor com dado sensível, pedido por terceiro | Precisa de autorização do juiz |

A assinatura do requerimento pode ser pelo gov.br. Modelo em `modelos/PEDIDO-CERTIDAO.md`.

## Onde pedir
- [registrocivil.org.br](https://www.registrocivil.org.br): portal oficial, com pagamento na hora.
- No próprio cartório. A lista fica no [Portal da Transparência](https://transparencia.registrocivil.org.br/cartorios).
- O preço muda por estado e por ano. Veja a tabela do tribunal de justiça antes.

Quem pede e paga é a pessoa. O Claude deixa o texto pronto.

## A matrícula diz onde está o livro
A certidão nova traz 32 números. Eles são o endereço do registro:

| Posição | O que é |
|---|---|
| 1 a 6 | cartório (código nacional) |
| 7 e 8 | acervo: 01 é próprio, outros são de cartório incorporado |
| 9 e 10 | 55, registro civil |
| 11 a 14 | ano do registro |
| 15 | tipo: 1 nascimento, 2 casamento, 3 religioso com efeito civil, 4 óbito, 5 natimorto, 6 proclamas, 7 outros |
| 16 a 20 | livro |
| 21 a 23 | folha |
| 24 a 30 | termo |
| 31 e 32 | dígito verificador |

```bash
python3 ferramentas/matricula.py "000000 01 55 1935 1 00012 034 0000567 00"
```

Cuidado: matrícula de pessoa viva é dado pessoal. Não ponha em lugar público.

## Certidão que dá outro avô
Quando a certidão de um irmão traz um avô diferente, não troque a árvore na hora. Compare os sobrenomes: se o "avô" tem o sobrenome de solteira da avó, pode ser o pai dela. Aí o papel trocou o avô pelo bisavô.

## Edital de casamento
Quem ia casar no cartório tinha o nome publicado. O edital dá idade, profissão, bairro e os pais dos dois. Serve muito para gente do século 20, quando o livro ainda está fechado. Ele anuncia, não prova que casou: procure a mulher com o sobrenome de casada.
