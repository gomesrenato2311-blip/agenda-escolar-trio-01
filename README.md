# Agenda Escolar

Agenda web para alunos: cada aluno cria uma conta, faz login e registra suas provas, trabalhos e outras tarefas. Os próximos prazos aparecem primeiro e o aluno pode pedir um lembrete por e-mail (simulado).

Tecnologias: HTML, CSS, JavaScript, Node.js, Express e MySQL.

**Integrantes do trio:** [Nome 1], [Nome 2], [Nome 3]

## O que você precisa ter instalado

- [Node.js](https://nodejs.org) 18 ou mais novo
- [MySQL](https://dev.mysql.com/downloads/) 8 ou mais novo, em execução

## Como executar

1. **Baixe o projeto** (Code → Download ZIP no GitHub) e extraia a pasta.
2. **Crie o banco e as tabelas** executando o script SQL. No terminal, dentro da pasta do projeto:

   ```
   mysql -u root -p < schema.sql
   ```

   (Se preferir, abra o `schema.sql` no MySQL Workbench e execute.)
3. **Configure a conexão.** Copie o arquivo `.env.example` para `.env` e preencha com os dados do seu MySQL:

   ```
   DB_USER=root
   DB_PASSWORD=sua_senha_do_mysql
   SESSION_SECRET=um-texto-longo-e-aleatorio
   ```

   O arquivo `.env` guarda senhas e **não deve ser enviado ao GitHub** (já está no `.gitignore`).
4. **Instale as dependências:**

   ```
   npm install
   ```
5. **Inicie o servidor:**

   ```
   npm start
   ```

   O terminal mostra `Agenda Escolar em execução: http://localhost:3000`. Se aparecer "Não foi possível conectar ao MySQL", confira o `.env` e se o passo 2 foi feito.
6. **Abra** http://localhost:3000 no navegador. Para testar no celular, conecte-o à mesma rede Wi-Fi e abra `http://IP-DO-COMPUTADOR:3000`.

## Estrutura

```
agenda-escolar-trio-01/
├── server.js        servidor Express: API, sessões e validações
├── db.js            conexão com o MySQL
├── schema.sql       criação do banco e das tabelas
├── package.json     dependências
├── .env.example     modelo das configurações (copie para .env)
└── public/          páginas, estilos e scripts do navegador
    ├── index.html, cadastro.html, agenda.html
    ├── css/estilo.css
    └── js/api.js, login.js, cadastro.js, agenda.js
```

## API

| Método | Rota | Função |
| --- | --- | --- |
| POST | /api/cadastro | Cria a conta (RN01) |
| POST | /api/login | Faz login (RN02) |
| POST | /api/logout | Encerra a sessão (RN02) |
| GET | /api/me | Dados da conta em uso |
| GET | /api/tarefas | Lista as tarefas da conta por data de entrega (RN04) |
| POST | /api/tarefas | Cria tarefa (RN03, RN06) |
| PUT | /api/tarefas/:id | Edita tarefa (RN05) |
| DELETE | /api/tarefas/:id | Exclui tarefa (RN05) |

## Segurança

- Senhas guardadas como hash (bcryptjs), nunca em texto puro.
- Consultas SQL parametrizadas (mysql2).
- A conta em uso vem da sessão no servidor; cada aluno só acessa as próprias tarefas.
- Credenciais do banco ficam no `.env`, fora do GitHub.

## Roteiro de teste rápido

1. Cadastre duas contas fictícias (por exemplo, Ana e Bruno).
2. Entre com cada uma e crie tarefas; confira que cada aluno vê só as suas.
3. Teste login inválido, e-mail repetido, edição, exclusão (confirmando e cancelando) e lembrete.
4. Repita o fluxo em uma tela de 360 px.

## Entrega no GitHub

Envie todos os arquivos, **menos** `node_modules` e `.env`. Se o repositório for privado, dê acesso ao professor.
