# Ferramentas

Python 3.9 ou mais novo, sem instalar nada. No Windows, troque `python3` por `py`. O Claude roda sozinho quando precisa.

| Script | Para quê |
|---|---|
| `grafias.py` | Lista as grafias antigas de um sobrenome, buscas com curinga e a expressão para achar todas |
| `pdf_texto.py` | Tira o texto de um PDF, página por página. Com `--ocr`, lê PDF que é foto |
| `nomes.py` | A lista de nomes da família: monta, anota formas novas e diz **quem dela aparece** em um papel, livro ou índice |
| `arquivos.py` | Dá nome e pasta aos papéis, faz o índice, acha repetidos e mostra os papéis de cada pessoa |
| `buscas.py` | O diário de buscas: diz se alguém já passou por um livro e até que página |
| `buscar_texto.py` | Procura uma palavra, frase ou expressão em livros já em texto |
| `indice_apeb.py` | Junta em uma linha cada processo do índice de inventários da Bahia. Base para outros arquivos |
| `matricula.py` | Lê os 32 números da certidão e diz livro, folha e termo |
| `processo.py` | Monta o número novo de um processo antigo |
| [`arvore/`](arvore/README.md) | Monta a página da árvore em HTML |
| `novidades.py` | Diz o que você descobriu e ainda não está aqui, e se escapou nome da sua família no texto que vai mandar |
| `confere.py` | Procura dado pessoal e link quebrado antes de publicar aqui |

## Um livro em PDF, do começo ao fim

```bash
python3 ferramentas/pdf_texto.py minha-familia/livros/livro.pdf minha-familia/livros/livro.txt
```

```bash
python3 ferramentas/nomes.py texto minha-familia/livros/livro.txt
```

Passa a família inteira pelo livro, com grafias e abreviações antigas, não só o ramo que levou até ele. Um livro de 200 páginas leva poucos segundos. Índice em tabela (`.tsv` ou `.csv`) é lido linha por linha.

Para uma palavra ou frase:

```bash
python3 ferramentas/buscar_texto.py minha-familia/livros/livro.txt "Vila do Ipê" --grafias
```

O `--ocr` usa o leitor do próprio Mac (precisa das ferramentas de desenvolvedor da Apple). Com `--rapido` sai em segundos, mas erra mais. Em outros sistemas, instale o [OCRmyPDF](https://ocrmypdf.readthedocs.io) com o idioma português.

Achou? Abra a imagem da página. A leitura automática troca letra e data.
