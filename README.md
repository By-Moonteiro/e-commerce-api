<div align="center">

# E-commerce API

API REST para gerenciamento de usuários, categorias, produtos e pedidos, desenvolvida como projeto de estudo e portfólio em backend.

[![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Fastify](https://img.shields.io/badge/Fastify-5-000000?style=for-the-badge&logo=fastify&logoColor=white)](https://fastify.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-336791?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Zod](https://img.shields.io/badge/Zod-4-3E67B1?style=for-the-badge&logo=zod&logoColor=white)](https://zod.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![pnpm](https://img.shields.io/badge/pnpm-11-F69220?style=for-the-badge&logo=pnpm&logoColor=white)](https://pnpm.io/)
[![JWT](https://img.shields.io/badge/JWT-Access_Token-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)](https://jwt.io/)
[![Vitest](https://img.shields.io/badge/Vitest-4-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![CI](https://img.shields.io/github/actions/workflow/status/By-Moonteiro/e-commerce-api/ci.yml?branch=main&style=for-the-badge&logo=githubactions&logoColor=white&label=CI)](https://github.com/By-Moonteiro/e-commerce-api/actions/workflows/ci.yml)

</div>

## Sobre o projeto

Este projeto foi desenvolvido durante a formação em Engenharia de Software para praticar fundamentos de desenvolvimento backend, organização de código, validação de dados, autenticação e persistência relacional.

A API implementa um fluxo básico de e-commerce, com gerenciamento de usuários, categorias, produtos, estoque e pedidos. Também conta com autenticação baseada em JWT para proteger os endpoints, utilizando Argon2 para armazenamento seguro de senhas.

O foco está em aplicar os conceitos estudados em um projeto funcional, evoluindo sua estrutura à medida que novos desafios aparecem.

## Funcionalidades

- Cadastro de usuários e gerenciamento do próprio perfil.
- CRUD de categorias e produtos, com escrita restrita a administradores (RBAC).
- Hash e verificação de senhas com Argon2, sem expor os hashes nas respostas de usuário.
- Filtro de produtos por categoria e parte do nome.
- Criação, consulta e cancelamento de pedidos do usuário autenticado.
- Cálculo do total no servidor e registro do preço unitário no momento da compra.
- Baixa de estoque na criação do pedido e reposição no cancelamento.
- Validação de payloads e variáveis de ambiente com Zod.
- Tratamento global de exceções e documentação interativa da API.
- Autenticação com JWT (Access Token) e proteção global de rotas por Guard.
- Rotas públicas definidas com o decorator `@Public()`.
- Rate limiting: 100 requisições por minuto para a API e 5 requisições por minuto para o login.

## Tecnologias

| Tecnologia                                                                              | Uso                                   |
| --------------------------------------------------------------------------------------- | ------------------------------------- |
| [NestJS](https://nestjs.com/) e [TypeScript](https://www.typescriptlang.org/)           | Estrutura da aplicação e linguagem    |
| [Fastify](https://fastify.dev/)                                                         | Adaptador HTTP                        |
| [Prisma](https://www.prisma.io/)                                                        | Acesso ao banco de dados e migrations |
| [PostgreSQL](https://www.postgresql.org/)                                               | Banco de dados relacional             |
| [Zod](https://zod.dev/)                                                                 | Validação de dados e configuração     |
| [OpenAPI](https://www.openapis.org/) e [Scalar](https://scalar.com/)                    | Documentação interativa               |
| [Argon2](https://github.com/ranisr/argon2)                                              | Hash de senhas                        |
| [Docker Compose](https://docs.docker.com/compose/)                                      | Banco de dados local                  |
| [pnpm](https://pnpm.io/)                                                                | Gerenciamento de pacotes              |
| [JWT](https://jwt.io/) e [@nestjs/jwt](https://docs.nestjs.com/security/authentication) | Autenticação e geração de tokens      |

## Arquitetura

O código é organizado por módulos de domínio (`users`, `categories`, `products` e `orders`) e utiliza o padrão Repository para separar os serviços da implementação de persistência.

```text
Controller → Service → Abstract Repository → Prisma Repository → PrismaService → PostgreSQL
```

Os contratos abstratos são usados na injeção de dependências do NestJS, enquanto os repositórios concretos cuidam do acesso ao banco. Nas operações de pedidos, as transações ajudam a manter os dados do pedido e do estoque consistentes. Além disso, a baixa de estoque é condicional e atômica: o banco só atualiza se houver quantidade suficiente, evitando que pedidos simultâneos vendam a mesma unidade.

### Autenticação

A autenticação é implementada por meio de um Guard global, responsável por verificar os tokens JWT nas rotas protegidas.

O fluxo de login valida as credenciais do usuário utilizando Argon2 e, em caso de sucesso, gera um Access Token. O decorator `@Public()` permite definir endpoints que não exigem autenticação.

### Autorização

Cada usuário tem um papel, `CUSTOMER` (padrão) ou `ADMIN`, incluído no token no login. O `RolesGuard` protege as rotas marcadas com `@Roles()`, respondendo `403 Forbidden` a quem não tem permissão. O primeiro administrador é promovido diretamente no banco.

## Como executar localmente

### Requisitos

- Node.js `24 LTS`.
- pnpm.
- Docker e Docker Compose.

### 1. Instale as dependências

```bash
pnpm install
```

### 2. Configure as variáveis de ambiente

Copie o arquivo de exemplo:

```bash
cp .env.example .env
```

Configure o `.env` com os valores do ambiente local. Para o banco criado pelo Docker Compose, use uma URL semelhante a:

```env
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://postgres:SUA_SENHA@localhost:5432/ecommerce?schema=public
```

Confira se a `DATABASE_URL` no seu `.env` é válida antes de iniciar a aplicação.

### Variáveis de autenticação

| Variável                | Descrição                                                 |
| ----------------------- | --------------------------------------------------------- |
| `JWT_ACCESS_SECRET`     | Segredo utilizado para assinar e verificar os tokens JWT. |
| `JWT_ACCESS_EXPIRES_IN` | Tempo de expiração dos tokens de acesso.                  |

Utilize um segredo forte e mantenha essas variáveis fora do controle de versão. Nunca compartilhe valores reais de credenciais.

### 3. Inicie o banco de dados

```bash
pnpm db:up
```

### 4. Gere o Prisma Client e aplique as migrations

```bash
pnpm prisma:generate
pnpm prisma:migrate
```

### 5. Inicie a API

```bash
pnpm start:dev
```

A API ficará disponível em `http://localhost:3000`. A documentação interativa estará em `http://localhost:3000/docs`.

## Endpoints

Todas as rotas são relativas a `http://localhost:3000`. Os parâmetros `:id` e os identificadores enviados no corpo devem ser UUIDs válidos.

| Método   | Rota                 | Sucesso          | Descrição                                      |
| -------- | -------------------- | ---------------- | ---------------------------------------------- |
| `POST`   | `/users`             | `201 Created`    | Cadastra um usuário                            |
| `GET`    | `/users/me`          | `200 OK`         | Retorna o perfil do usuário autenticado        |
| `PUT`    | `/users/me`          | `200 OK`         | Atualiza o próprio perfil                      |
| `DELETE` | `/users/me`          | `200 OK`         | Remove a própria conta                         |
| `POST`   | `/categories`        | `201 Created`    | Cadastra uma categoria                         |
| `GET`    | `/categories`        | `200 OK`         | Lista categorias                               |
| `GET`    | `/categories/:id`    | `200 OK`         | Busca uma categoria                            |
| `PATCH`  | `/categories/:id`    | `200 OK`         | Atualiza uma categoria                         |
| `DELETE` | `/categories/:id`    | `204 No Content` | Remove uma categoria                           |
| `POST`   | `/products`          | `201 Created`    | Cadastra um produto                            |
| `GET`    | `/products`          | `200 OK`         | Lista produtos                                 |
| `GET`    | `/products/:id`      | `200 OK`         | Busca um produto                               |
| `PATCH`  | `/products/:id`      | `200 OK`         | Atualiza um produto                            |
| `DELETE` | `/products/:id`      | `204 No Content` | Remove um produto                              |
| `POST`   | `/orders`            | `201 Created`    | Cria um pedido e baixa o estoque               |
| `GET`    | `/orders`            | `200 OK`         | Lista pedidos                                  |
| `GET`    | `/orders/:id`        | `200 OK`         | Busca um pedido com seus itens                 |
| `PATCH`  | `/orders/:id/cancel` | `200 OK`         | Cancela um pedido pendente e repõe o estoque   |
| `POST`   | `/auth/login`        | `200 OK`         | Autentica um usuário e retorna um Access Token |

### Autenticação das requisições

As rotas protegidas exigem um token JWT válido no cabeçalho `Authorization`, utilizando o esquema Bearer.

```http
Authorization: Bearer <access_token>
```

### Parâmetros de consulta

| Rota            | Parâmetro    | Descrição                                                   |
| --------------- | ------------ | ----------------------------------------------------------- |
| `GET /products` | `categoryId` | Filtra pelo UUID da categoria                               |
| `GET /products` | `search`     | Busca parte do nome sem diferenciar maiúsculas e minúsculas |

### Exemplo: criar um pedido

Os produtos devem existir previamente. Envie os produtos e suas quantidades; o total e o preço unitário são calculados pela API.

```bash
curl -X POST http://localhost:3000/orders \
  -H 'Authorization: Bearer <access_token>' \
  -H 'Content-Type: application/json' \
  -d '{
    "items": [
      { "productId": "6ba7b810-9dad-41d1-80b4-00c04fd430c8", "quantity": 2 }
    ]
  }'
```

A API calcula o total a partir dos preços dos produtos e registra o preço unitário aplicado no momento da compra. Não inclua `total` ou `unitPrice` na requisição.

## Scripts úteis

| Comando                       | Descrição                                 |
| ----------------------------- | ----------------------------------------- |
| `pnpm start:dev`              | Inicia a API em modo de desenvolvimento   |
| `pnpm build`                  | Compila a aplicação                       |
| `pnpm typecheck`              | Verifica os tipos TypeScript              |
| `pnpm format:check`           | Confere a formatação sem alterar arquivos |
| `pnpm format`                 | Formata o código com Oxfmt                |
| `pnpm lint`                   | Analisa o código com Oxlint               |
| `pnpm test`                   | Roda os testes com Vitest                 |
| `pnpm db:up` / `pnpm db:down` | Inicia ou para o PostgreSQL local         |
| `pnpm prisma:generate`        | Gera o Prisma Client                      |
| `pnpm prisma:migrate`         | Executa migrations em desenvolvimento     |
| `pnpm prisma:studio`          | Abre o Prisma Studio                      |

Outros comandos disponíveis estão definidos no `package.json`.

## Integração contínua

A cada push ou pull request para a `main`, o GitHub Actions instala as dependências, gera o Prisma Client e verifica formatação (Oxfmt), lint (Oxlint), tipos, testes e build.

## Limitações atuais

- As listagens não possuem paginação.
- A autenticação utiliza somente Access Tokens, sem implementação de Refresh Tokens.
- A cobertura de testes automatizados ainda é parcial.
- A contagem do rate limit fica em memória: zera ao reiniciar e não é compartilhada entre instâncias.

## Uso de ferramentas de IA

GitHub Copilot e Claude foram utilizados como apoio durante o desenvolvimento, para explorar soluções, auxiliar em tarefas repetitivas e revisar implementações. As decisões e a validação do comportamento da aplicação fazem parte do processo de desenvolvimento do projeto.
