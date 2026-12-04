# 🎓 SisMat — Sistema de Matrículas 👨‍💻

> [!NOTE]
> Sistema web para a **informatização das matrículas de uma universidade**: a secretaria monta o currículo do semestre,
> os alunos se matriculam (4 disciplinas obrigatórias + 2 optativas) dentro do período definido, os professores consultam
> seus alunos e o Sistema de Cobranças é notificado automaticamente.

<table>
  <tr>
    <td width="800px">
      <div align="justify">
        O <b>SisMat</b> foi desenvolvido no <b>Laboratório 03</b> da disciplina <i>Desenvolvimento de Interfaces Web (DIW)</i> do curso de
        <b>Engenharia de Software</b> da <b>PUC Minas</b>. O projeto parte da descrição fornecida pelo <i>Product Owner</i>, passa pela
        <b>modelagem UML</b> (casos de uso, histórias de usuário, diagrama de classes e arquitetura) e chega a um <b>protótipo funcional</b>
        construído com <b>HTML5, CSS3 e JavaScript</b>, interface em <b>Bootstrap 5</b> e persistência/autenticação no <b>Supabase</b>
        (PostgreSQL + Supabase Auth). Todas as regras de negócio são validadas no navegador <i>e</i> garantidas no banco de dados.
      </div>
    </td>
    <td>
      <div align="center">
        <img src="docs/screenshots/login.png" alt="Tela de login do SisMat" width="160px"/>
      </div>
    </td>
  </tr>
</table>

---

## 🚧 Status do Projeto

![Versão](https://img.shields.io/badge/Versão-v1.0.0-blue?style=for-the-badge)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3.3-7952B3?style=for-the-badge&logo=bootstrap&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20Auth-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)

✅ Modelo de Análise · ✅ Projeto Estrutural · ✅ Protótipo implementado · ✅ Diagramas revisados

---

## 📚 Índice
- [Links Úteis](#-links-úteis)
- [Sobre o Projeto](#-sobre-o-projeto)
- [Funcionalidades Principais](#-funcionalidades-principais)
- [Regras de Negócio](#-regras-de-negócio)
- [Modelo de Análise](#-modelo-de-análise)
  - [Diagrama de Casos de Uso](#diagrama-de-casos-de-uso)
  - [Histórias de Usuário](#histórias-de-usuário)
- [Projeto Estrutural](#-projeto-estrutural)
  - [Diagrama de Classes](#diagrama-de-classes)
  - [Alinhamento Modelo × Código](#alinhamento-modelo--código)
- [Tecnologias Utilizadas](#-tecnologias-utilizadas)
- [Arquitetura](#-arquitetura)
- [Instalação e Execução](#-instalação-e-execução)
- [Deploy](#-deploy)
- [Estrutura de Pastas](#-estrutura-de-pastas)
- [Demonstração](#-demonstração)
- [Testes](#-testes)
- [Documentações utilizadas](#-documentações-utilizadas)
- [Autores](#-autores)
- [Licença](#-licença)

---

## 🔗 Links Úteis
* 🌐 **Demo Online:** [Acesse a Aplicação Web](<link-da-demo-web>)
  > 💻 Link da aplicação publicada (GitHub Pages, Vercel ou Netlify).
* 📖 **Diagramas UML (fontes PlantUML):** [`docs/diagramas`](docs/diagramas)
* 🗄️ **Script do banco:** [`database/schema.sql`](database/schema.sql)

---

## 📝 Sobre o Projeto

Uma universidade pretende informatizar seu sistema de matrículas. Hoje, a secretaria gera o currículo de cada semestre e mantém
as informações de disciplinas, professores e alunos manualmente. O **SisMat** resolve esse problema oferecendo:

- **Para a secretaria:** cadastro de cursos, currículos por semestre, disciplinas, professores, alunos e períodos de matrícula,
  além do encerramento do período, que decide automaticamente quais disciplinas serão ofertadas.
- **Para o aluno:** matrícula e cancelamento on-line durante o período, com controle visual dos limites e das vagas.
- **Para o professor:** consulta dos alunos matriculados em cada uma das suas disciplinas.
- **Para o Sistema de Cobranças:** notificação automática do que cada aluno deve pagar no semestre.

**Contexto:** projeto acadêmico (Laboratório 03 — DIW, PUC Minas), valendo 15 pontos.

---

## ✨ Funcionalidades Principais

- 🔐 **Autenticação segura:** login com e-mail e senha via **Supabase Auth**; cada perfil (Aluno, Professor, Secretaria) acessa apenas a sua área.
- 🧑‍🎓 **Matrícula on-line:** o aluno escolhe até **4 disciplinas como 1ª opção (obrigatórias)** e **2 optativas** por semestre.
- ❌ **Cancelamento de matrícula** durante o período de matrículas.
- 📊 **Controle de vagas em tempo real:** barra de ocupação `x/60` e destaque do mínimo de 3 alunos.
- 🏫 **Gestão acadêmica (secretaria):** CRUD de cursos, períodos, currículos, disciplinas e usuários (alunos, professores e secretaria).
- 🏁 **Encerramento do período:** disciplinas com ≥ 3 alunos ficam **ativas**; as demais são **canceladas** automaticamente.
- 💰 **Integração com o Sistema de Cobranças:** a cada inscrição/cancelamento, o sistema de cobranças é notificado com a quantidade de disciplinas e o valor do semestre.
- 👨‍🏫 **Área do professor:** lista de alunos por disciplina, com exportação **CSV** e impressão.
- 📱 **Interface responsiva** com Bootstrap 5.

---

## 📏 Regras de Negócio

| # | Regra | Onde é garantida |
| :-: | :--- | :--- |
| RN01 | Cada curso tem nome, número de créditos e é constituído por diversas disciplinas (via currículo do semestre). | Tabelas `cursos`, `curriculos`, `disciplinas` |
| RN02 | O aluno pode se matricular em no máximo **4 disciplinas obrigatórias** (1ª opção) e **2 optativas** por semestre. | `Aluno.validarMatricula()` + função SQL `matricular` |
| RN03 | Matrículas e cancelamentos só são permitidos **durante o período de matrículas**. | `PeriodoMatricula.estaAberto()` + funções SQL |
| RN04 | Uma disciplina aceita no máximo **60 alunos**; ao atingir o limite, as inscrições são encerradas. | `Disciplina.estaLotada()` + função SQL (com *lock*) |
| RN05 | Ao final do período, disciplina com **menos de 3 alunos** é **cancelada**; as demais ficam **ativas**. | `Secretaria.encerrarPeriodo()` → função SQL `encerrar_periodo` |
| RN06 | Após a inscrição do aluno no semestre, o **Sistema de Cobranças é notificado**. | `SistemaCobrancas.notificar()` → função SQL `notificar_cobranca` |
| RN07 | Professores consultam os alunos matriculados em **suas** disciplinas. | `Professor.listarAlunos()` + políticas RLS |
| RN08 | Todos os usuários possuem **senha** validada no login. | Supabase Auth |
| RN09 | Um aluno não pode se matricular duas vezes na mesma disciplina. | Validação JS + índice único parcial |

---

## 🔍 Modelo de Análise

### Diagrama de Casos de Uso

<p align="center"><img src="docs/diagramas/caso-de-uso.png" alt="Diagrama de casos de uso" width="850"></p>

> Fonte: [`docs/diagramas/caso-de-uso.puml`](docs/diagramas/caso-de-uso.puml)

### Histórias de Usuário

#### 👤 Usuário (todos)

**US01 — Efetuar login**
> **Como** usuário do sistema, **quero** entrar com meu e-mail e senha **para** acessar as funcionalidades do meu perfil.

- [x] E-mail e senha inválidos exibem a mensagem "E-mail ou senha inválidos".
- [x] Após o login, o usuário é direcionado para a área do seu perfil (Aluno, Professor ou Secretaria).
- [x] Páginas internas não podem ser acessadas sem login nem por outro perfil.
- [x] O usuário pode sair (logout) a qualquer momento.

#### 🧑‍🎓 Aluno

**US02 — Matricular-se em disciplinas obrigatórias**
> **Como** aluno, **quero** me matricular em até 4 disciplinas como 1ª opção **para** cursá-las no próximo semestre.

- [x] Só é possível durante o período de matrículas aberto.
- [x] O sistema impede a 5ª matrícula obrigatória no semestre.
- [x] Não é possível se matricular em disciplina lotada (60 alunos) ou não aberta.
- [x] Não é possível se matricular duas vezes na mesma disciplina.

**US03 — Matricular-se em disciplinas optativas**
> **Como** aluno, **quero** escolher até 2 disciplinas optativas **para** ter alternativas caso alguma não seja ofertada.

- [x] O sistema impede a 3ª matrícula optativa no semestre.
- [x] As mesmas regras de período, vagas e duplicidade da US02 se aplicam.

**US04 — Cancelar matrícula**
> **Como** aluno, **quero** cancelar uma matrícula feita anteriormente **para** ajustar minha grade.

- [x] O cancelamento exige confirmação.
- [x] Só é possível durante o período de matrículas.
- [x] A vaga é liberada e o contador de obrigatórias/optativas é atualizado.

**US05 — Consultar minhas matrículas e cobranças**
> **Como** aluno, **quero** ver minhas matrículas, créditos e o valor do semestre **para** acompanhar minha situação.

- [x] Exibe contadores `x/4` obrigatórias e `x/2` optativas, créditos e valor da cobrança.
- [x] Exibe a situação de cada disciplina (Aberta, Ativa, Cancelada).
- [x] Permite consultar semestres anteriores.

#### 👨‍🏫 Professor

**US06 — Consultar alunos matriculados**
> **Como** professor, **quero** saber quais alunos estão matriculados em cada disciplina que leciono **para** me organizar para as aulas.

- [x] O professor vê apenas as suas disciplinas.
- [x] Para cada disciplina: nome, matrícula, e-mail e tipo de matrícula dos alunos.
- [x] É possível exportar a lista em CSV ou imprimi-la.

#### 🏫 Secretaria

**US07 — Manter cursos**
> **Como** secretaria, **quero** cadastrar, editar e excluir cursos (nome e créditos) **para** organizar a oferta da universidade.

**US08 — Gerar o currículo do semestre**
> **Como** secretaria, **quero** gerar o currículo de cada curso para um semestre **para** definir quais disciplinas serão oferecidas.

- [x] Não é permitido gerar dois currículos do mesmo curso para o mesmo semestre.

**US09 — Manter disciplinas**
> **Como** secretaria, **quero** cadastrar disciplinas no currículo (código, nome, créditos, valor e professor) **para** disponibilizá-las aos alunos.

- [x] Código único por currículo; exibe ocupação de vagas e status.
- [x] Permite ver os alunos matriculados em cada disciplina.

**US10 — Manter alunos e professores**
> **Como** secretaria, **quero** cadastrar alunos e professores com senha inicial **para** que eles possam acessar o sistema.

- [x] E-mail duplicado é bloqueado; matrícula/registro é único.
- [x] Aluno é vinculado a um curso.

**US11 — Manter período de matrículas**
> **Como** secretaria, **quero** definir data/hora de início e fim do período de matrículas do semestre **para** controlar quando os alunos podem se inscrever.

**US12 — Encerrar o período de matrículas**
> **Como** secretaria, **quero** encerrar o período **para** que o sistema defina automaticamente quais disciplinas serão ofertadas.

- [x] Disciplinas com 3 ou mais alunos ficam **Ativas**; as demais ficam **Canceladas**.
- [x] Matrículas de disciplinas canceladas deixam de valer e as cobranças são recalculadas.

#### 💰 Sistema de Cobranças (ator externo)

**US13 — Receber notificação de cobrança**
> **Como** Sistema de Cobranças, **quero** ser notificado quando o aluno se inscreve no semestre **para** cobrá-lo pelas disciplinas.

- [x] A notificação contém aluno, semestre, quantidade de disciplinas e valor total, calculados no servidor.
- [x] A secretaria pode consultar e exportar (CSV) todas as notificações.

---

## 🧱 Projeto Estrutural

### Diagrama de Classes

<p align="center"><img src="docs/diagramas/classes.png" alt="Diagrama de classes" width="850"></p>

> Fonte: [`docs/diagramas/classes.puml`](docs/diagramas/classes.puml)

### Alinhamento Modelo × Código

Cada classe do diagrama corresponde a um módulo JavaScript (ES Modules) com os mesmos atributos e métodos:

| Classe (UML) | Arquivo | Persistência (Supabase) |
| :--- | :--- | :--- |
| `Usuario` (abstrata) | [`js/models/Usuario.js`](js/models/Usuario.js) | `auth.users` + `profiles` |
| `Aluno` | [`js/models/Aluno.js`](js/models/Aluno.js) | `profiles` (tipo = ALUNO) |
| `Professor` | [`js/models/Professor.js`](js/models/Professor.js) | `profiles` (tipo = PROFESSOR) |
| `Secretaria` | [`js/models/Secretaria.js`](js/models/Secretaria.js) | `profiles` (tipo = SECRETARIA) |
| `Curso` | [`js/models/Curso.js`](js/models/Curso.js) | `cursos` |
| `PeriodoMatricula` | [`js/models/PeriodoMatricula.js`](js/models/PeriodoMatricula.js) | `periodos_matricula` |
| `Curriculo` | [`js/models/Curriculo.js`](js/models/Curriculo.js) | `curriculos` |
| `Disciplina` | [`js/models/Disciplina.js`](js/models/Disciplina.js) | `disciplinas` / `vw_disciplinas` |
| `Matricula` | [`js/models/Matricula.js`](js/models/Matricula.js) | `matriculas` |
| `Cobranca` | [`js/models/Cobranca.js`](js/models/Cobranca.js) | `cobrancas` |
| `SistemaCobrancas` | [`js/services/SistemaCobrancas.js`](js/services/SistemaCobrancas.js) | RPC `notificar_cobranca` |
| `AuthService` | [`js/services/AuthService.js`](js/services/AuthService.js) | Supabase Auth |

#### Modelo de dados (PostgreSQL)

<p align="center"><img src="docs/diagramas/modelo-dados.png" alt="Modelo de dados" width="750"></p>

#### Sequência — Matricular-se em disciplina

<p align="center"><img src="docs/diagramas/sequencia-matricula.png" alt="Diagrama de sequência da matrícula" width="750"></p>

---

## 🛠 Tecnologias Utilizadas

### 💻 Front-end
* **Estrutura e lógica:** HTML5, CSS3 e JavaScript (ES Modules, sem etapa de build)
* **Interface:** Bootstrap 5.3.3 + Bootstrap Icons 1.11.3 (via CDN)
* **Cliente do banco:** [supabase-js v2](https://supabase.com/docs/reference/javascript) (via CDN jsDelivr)

### 🖥️ Back-end (BaaS)
* **Banco de dados:** Supabase (PostgreSQL) com **Row Level Security** e funções **RPC** (PL/pgSQL)
* **Autenticação:** Supabase Auth (e-mail e senha)

### ⚙️ Infraestrutura
* **Hospedagem do front-end:** qualquer servidor estático (GitHub Pages, Vercel, Netlify)
* **Modelagem:** PlantUML

---

## 🏗 Arquitetura

O sistema segue uma arquitetura **cliente-servidor com BaaS (Backend as a Service)**, organizada no padrão **MVC** no front-end:

- **View** (`index.html`, `pages/*.html`): páginas HTML com componentes Bootstrap (tabelas, cards, modais, toasts).
- **Controller** (`js/pages/*.js`): tratam eventos da interface, chamam o modelo e atualizam a tela.
- **Model** (`js/models/*.js`): classes de domínio do diagrama de classes, com regras de negócio e acesso aos dados.
- **Services** (`js/services/*.js`): autenticação (`AuthService`) e integração com o Sistema de Cobranças (`SistemaCobrancas`).
- **Supabase:** Auth (login/senha), API REST automática (PostgREST) e PostgreSQL.

**Decisões arquiteturais importantes**

- **Regras críticas no banco:** matrícula, cancelamento, notificação de cobrança e encerramento do período são funções
  `SECURITY DEFINER` no PostgreSQL. Mesmo que alguém altere o JavaScript no navegador, não consegue burlar os limites (4+2, 60 alunos,
  período aberto). A validação no JS existe para dar *feedback* imediato ao usuário.
- **Concorrência:** a função `matricular` usa `SELECT ... FOR UPDATE` na disciplina e no aluno, impedindo que duas matrículas simultâneas ultrapassem 60 vagas.
- **Segurança (RLS):** o aluno só vê as próprias matrículas e cobranças; o professor só vê alunos das suas disciplinas; apenas a secretaria escreve nos cadastros.
  Todo usuário novo nasce como `ALUNO` (via *trigger*), e só a secretaria pode alterar o tipo — ninguém consegue se autopromover.
- **Sem build:** ES Modules nativos do navegador + CDNs, facilitando a execução e a correção.

<p align="center"><img src="docs/diagramas/arquitetura.png" alt="Diagrama de arquitetura" width="800"></p>

---

## 🔧 Instalação e Execução

### Pré-requisitos
* Uma conta gratuita no [Supabase](https://supabase.com)
* Um servidor estático local — **ES Modules não funcionam abrindo o arquivo direto (`file://`)**. Use uma das opções:
  extensão **Live Server** do VS Code, `npx serve` (Node.js) ou `python -m http.server`.

### 💾 1. Banco de dados (Supabase)

1. Crie um projeto no Supabase.
2. Abra **SQL Editor → New query**, cole o conteúdo de [`database/schema.sql`](database/schema.sql) e clique em **Run**.
3. *(Opcional)* Rode também [`database/seed.sql`](database/seed.sql) para criar cursos, um período aberto e disciplinas de exemplo.
4. Em **Authentication → Sign In / Providers → Email**, **desative "Confirm email"** (assim os usuários criados pela secretaria já podem entrar).
5. Crie o **primeiro usuário da secretaria**: **Authentication → Users → Add user → Create new user** (marque *Auto Confirm User*).
   Depois, no SQL Editor, promova-o:

```sql
update public.profiles set tipo = 'SECRETARIA', nome = 'Secretaria Acadêmica'
where email = 'secretaria@universidade.edu';
```

### 🔑 2. Variáveis de configuração

Edite [`js/config.js`](js/config.js) com os dados de **Project Settings → API** (ou **Connect**) do Supabase:

| Constante | Descrição | Exemplo |
| :--- | :--- | :--- |
| `SUPABASE_URL` | URL do projeto | `https://abcdxyz.supabase.co` |
| `SUPABASE_ANON_KEY` | Chave pública `anon` (ou *publishable key*) | `eyJhbGciOi...` / `sb_publishable_...` |

> A chave `anon` é pública por definição; a proteção dos dados é feita pelas políticas **RLS** do `schema.sql`. **Nunca** use a chave `service_role` no front-end.

### ⚡ 3. Executar

```bash
npx serve .
```

ou

```bash
python -m http.server 5500
```

Acesse `http://localhost:5500` (ou a porta exibida), entre com o usuário da secretaria e cadastre professores e alunos na aba **Usuários**.

### 🧭 Roteiro rápido de uso
1. **Secretaria:** cadastra cursos → período de matrícula → gera currículo (curso + semestre) → cadastra disciplinas e professores → cadastra alunos.
2. **Aluno:** entra, escolhe as disciplinas (obrigatórias/optativas) e acompanha a cobrança.
3. **Professor:** entra e consulta os alunos de cada disciplina.
4. **Secretaria:** ao fim do prazo, clica em **Encerrar** no período para ativar/cancelar as disciplinas.

---

## 🚀 Deploy

O projeto é 100% estático, então basta publicar a pasta raiz:

- **GitHub Pages:** *Settings → Pages → Deploy from a branch → `main` / root*. Os caminhos são relativos, funcionando também em subpastas.
- **Vercel / Netlify:** importe o repositório sem comando de build e com diretório de saída `/`.

---

## 📂 Estrutura de Pastas

```
.
├── index.html                    # Login
├── pages/
│   ├── aluno.html                # Área do aluno
│   ├── professor.html            # Área do professor
│   └── secretaria.html           # Área da secretaria
├── css/
│   └── style.css                 # Estilos complementares ao Bootstrap
├── js/
│   ├── config.js                 # URL e chave pública do Supabase
│   ├── supabaseClient.js         # Cliente supabase-js
│   ├── ui.js                     # Utilitários de interface (toasts, modais, badges)
│   ├── models/                   # Classes do diagrama de classes
│   │   ├── Usuario.js  Aluno.js  Professor.js  Secretaria.js
│   │   ├── Curso.js  Curriculo.js  PeriodoMatricula.js
│   │   └── Disciplina.js  Matricula.js  Cobranca.js
│   ├── services/
│   │   ├── AuthService.js        # Login, logout e proteção de páginas
│   │   └── SistemaCobrancas.js   # Integração com o Sistema de Cobranças
│   └── pages/                    # Controllers de cada página
│       ├── login.js  aluno.js  professor.js  secretaria.js
├── database/
│   ├── schema.sql                # Tabelas, view, funções RPC, trigger e RLS
│   └── seed.sql                  # Dados de exemplo
└── docs/
    ├── diagramas/                # Fontes .puml e imagens .png dos diagramas UML
    └── screenshots/              # Capturas de tela
```

---

## 🎥 Demonstração

### 🌐 Aplicação Web

| Login | Área do Aluno |
| :---: | :---: |
| <img src="docs/screenshots/login.png" alt="Login" width="420"> | <img src="docs/screenshots/aluno.png" alt="Área do aluno" width="420"> |
| **Professor — alunos da disciplina** | **Secretaria — disciplinas após encerramento** |
| <img src="docs/screenshots/professor.png" alt="Área do professor" width="420"> | <img src="docs/screenshots/secretaria.png" alt="Área da secretaria" width="420"> |

---

## 🧪 Testes

### Banco de dados
As regras de negócio foram testadas executando o `schema.sql` em PostgreSQL e simulando cada perfil:

| Cenário | Resultado esperado |
| :--- | :--- |
| Aluno faz 4 matrículas obrigatórias e tenta a 5ª | 5ª recusada: "no máximo 4 disciplinas obrigatórias" |
| Aluno faz 2 optativas e tenta a 3ª | 3ª recusada |
| Aluno se matricula duas vezes na mesma disciplina | Recusado |
| 60 alunos na disciplina e o 61º tenta | Recusado: "atingiu o limite de 60 alunos" |
| Matrícula/cancelamento fora do período | Recusado |
| Aluno tenta inserir matrícula direto na tabela ou mudar seu tipo para SECRETARIA | Bloqueado pelo RLS |
| Professor tenta matricular / criar curso | Recusado |
| Encerrar período com disciplinas de 60, 3, 2 e 1 alunos | 60 e 3 → **ATIVA**; 2 e 1 → **CANCELADA** |
| Cobrança após encerramento | Recalculada sem as disciplinas canceladas |

### Interface (E2E)
Fluxo completo executado no navegador (Chromium/Playwright): login inválido, proteção de rotas, cadastro de alunos pela secretaria,
e-mail duplicado, curso/período/currículo/disciplina, matrícula 4+2 com botões bloqueados, cancelamento com atualização da cobrança,
visão do professor, encerramento do período e layout mobile.

---

## 🔗 Documentações utilizadas

* 📖 [Bootstrap 5 — Documentação](https://getbootstrap.com/docs/5.3/getting-started/introduction/)
* 📖 [Supabase — Documentação](https://supabase.com/docs)
* 📖 [Supabase — Biblioteca JavaScript (supabase-js)](https://supabase.com/docs/reference/javascript/introduction)
* 📖 [Supabase Auth — Autenticação](https://supabase.com/docs/guides/auth)
* 📖 [Supabase — Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
* 📖 [PlantUML — Diagramas UML](https://plantuml.com/pt/)
* 📖 [Projetos de exemplo (repositório da disciplina)](https://github.com/joaopauloaramuni/desenvolvimento-de-interfaces-web)

---

## 👥 Autores

| 👤 Nome | 🖼️ Foto | :octocat: GitHub |
| :---: | :---: | :---: |
| Seu Nome | <img src="https://github.com/SEU-USUARIO.png" width="80" alt="Foto"> | [SEU-USUARIO](https://github.com/SEU-USUARIO) |

**Professor:** João Paulo Carneiro Aramuni — Desenvolvimento de Interfaces Web, PUC Minas.

---

## 📄 Licença

Projeto acadêmico desenvolvido para fins educacionais na PUC Minas.
