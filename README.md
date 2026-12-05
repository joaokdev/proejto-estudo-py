# Estante Aberta 📚

Um diário de leitura simples e acolhedor, feito para praticar Python e desenvolvimento web. A aplicação combina um painel em português, uma estante pessoal persistida em SQLite e busca de livros no catálogo público da Open Library.

> **Projeto de estudo:** o objetivo é aprender, passo a passo, como uma interface web conversa com um servidor Python e como os dados podem ser guardados localmente.

## O que dá para fazer

- Ver um resumo de livros guardados, leituras em andamento e leituras concluídas.
- Pesquisar livros por título, autor ou assunto usando a API da Open Library.
- Adicionar um resultado à estante pessoal.
- Começar uma leitura, registrar páginas lidas e acompanhar o progresso.
- Filtrar a estante por situação e buscar entre os próprios livros.
- Remover um livro da coleção.
- Usar a interface responsiva em telas grandes ou pequenas.

O banco é criado automaticamente na pasta `instance/` na primeira execução. A estante começa com quatro exemplos para que o painel não apareça vazio; você pode removê-los e adicionar os seus.

## Direção visual

A interface usa uma paleta de papel, verde-biblioteca e terracota. Os títulos de seção usam Newsreader; os nomes dos livros recebem Cormorant Garamond, uma serifada de exibição inspirada na tradição Garamond, aplicada em corpo maior e peso semibold para manter a leitura nítida nos cartões. Manrope fica responsável pela navegação e pelos dados. O contraste, o espaço entre grupos e a adaptação para telas menores ajudam a deixar as ações e o progresso fáceis de localizar.

## Tecnologias

- **Python 3.10 ou superior** e **Flask** no servidor.
- **SQLite** para persistência local, sem precisar instalar um servidor de banco de dados.
- **HTML, CSS e JavaScript** sem framework no front-end.
- **Open Library Search API** para consultar livros e capas.
- **Lucide** para ícones e fontes Cormorant Garamond, Newsreader e Manrope para uma hierarquia tipográfica editorial.

## Como executar

### 1. Preparar o ambiente

Windows PowerShell:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

macOS ou Linux:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

### 2. Iniciar a aplicação

```bash
python app.py
```

Abra [http://127.0.0.1:5000](http://127.0.0.1:5000) no navegador. A busca do catálogo requer conexão com a internet. A estante local continua disponível mesmo quando a API externa estiver fora do ar.

Para escolher outro local para o arquivo SQLite, defina a variável de ambiente `ESTANTE_DB` antes de iniciar o servidor.

## Organização do projeto

```text
Estante-Aberta/
├── app.py                 # rotas, integração com catálogo e acesso ao SQLite
├── requirements.txt       # dependências Python
├── templates/
│   └── index.html         # estrutura da interface
└── static/
    ├── favicon.svg        # símbolo da estante no navegador
    ├── app.js             # interações e comunicação com o servidor
    └── style.css          # layout, cores e adaptação para telas menores
```

## Como funciona por dentro

1. O navegador carrega a página HTML e os arquivos de estilo e interação.
2. O JavaScript consulta `/api/books` para montar os cartões e os indicadores.
3. O Flask valida as ações e lê ou atualiza os livros no SQLite.
4. Quando você pesquisa, o servidor consulta a Open Library e devolve apenas os campos necessários para a interface.

Rotas principais: `GET /api/books`, `POST /api/books`, `PATCH /api/books/<id>`, `DELETE /api/books/<id>` e `GET /api/search?q=...`.

## Ideias para continuar aprendendo

- Criar uma meta de leitura anual editável.
- Adicionar notas pessoais e avaliações aos livros.
- Criar um histórico semanal de páginas lidas.
- Aprender a publicar a aplicação em um serviço de hospedagem.

## Créditos

Os dados bibliográficos e imagens de capa vêm da [Open Library](https://openlibrary.org/developers/api). O ícone visual usa [Lucide](https://lucide.dev/). As capas dependem da disponibilidade dos registros no catálogo. Fontes tipográficas servidas pelo Google Fonts.
