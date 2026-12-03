# Tentativa de ambiente de produção local — Termux + Tailscale

> **Status:** planejamento / laboratório — ainda não aprovado para produção.
>
> **Objetivo:** avaliar a possibilidade de hospedar frontend, backend e PostgreSQL do Blue Admin em um Redmi 14C com Android, usando Termux e uma rede privada para permitir acesso somente a dispositivos autorizados.
>
> **Regra principal:** este documento descreve uma tentativa controlada. Nenhuma etapa autoriza migrar o banco real, colocar dados de produção no aparelho ou considerar o ambiente confiável antes dos testes de compatibilidade, segurança, estabilidade e recuperação.

---

## 1. Contexto e objetivo

A EMEG precisa de um ambiente seguro, simples de acessar e com o menor custo recorrente possível. O uso esperado é pequeno, com aproximadamente dois usuários simultâneos e, excepcionalmente, três.

A hipótese a validar é utilizar um equipamento já disponível (inicialmente o Redmi 14C) como servidor local:

- **Frontend:** aplicação React compilada pelo Vite.
- **Backend:** API Node.js + Express + TypeScript.
- **Banco de dados:** PostgreSQL.
- **ORM:** Prisma.
- **Conectividade privada:** Tailscale durante o laboratório.
- **Sistema operacional hospedeiro:** Android, com ambiente Termux.

Os dispositivos autorizados também terão o cliente da rede privada instalado. Eles acessarão a aplicação pelo endereço privado do equipamento servidor, sem publicar diretamente o PostgreSQL na internet.

A arquitetura pretende reduzir a quantidade de serviços externos e manter a aplicação e os dados sob controle da EMEG. Em contrapartida, o aparelho, sua energia, sua conexão com a internet e o Android passam a ser dependências críticas.

### O que este experimento precisa provar

1. PostgreSQL funciona de forma confiável no Termux e mantém os dados após reinicializações.
2. O Prisma Client atual do projeto é gerado e executado corretamente no ambiente Android/Termux.
3. As dependências nativas do backend, especialmente `bcrypt`, podem ser instaladas e executadas.
4. O backend consegue servir o frontend compilado e atender às rotas da API pela mesma origem.
5. Dispositivos autorizados conseguem acessar o serviço pela rede privada.
6. O Android mantém os processos ativos por períodos prolongados e permite recuperação após reinicialização.
7. Backups podem ser gerados e restaurados em outro equipamento.
8. O custo/licença da solução de rede é compatível com uso comercial pela EMEG.

---

## 2. Arquitetura proposta

### 2.1 Visão geral

```text
Dispositivo autorizado 1 ─┐
Dispositivo autorizado 2 ─┼── Rede privada (Tailscale) ──┐
Dispositivo autorizado 3 ─┘                              │
                                                         ▼
                                                Redmi 14C / Termux
                                                ├── Frontend React (dist)
                                                ├── Backend Express
                                                └── PostgreSQL
```

O Tailscale fornece conectividade privada entre os dispositivos. Ele **não hospeda** o Blue Admin e não substitui a autenticação e autorização implementadas pela aplicação.

### 2.2 Fluxo HTTP pretendido

O frontend será compilado e servido pelo próprio Express. Assim, navegador e API poderão utilizar a mesma origem:

```text
http://<endereco-privado-do-servidor>:<porta>/
http://<endereco-privado-do-servidor>:<porta>/api/...
```

O endereço e a porta definitivos serão escolhidos durante o laboratório. Não registrar endereços privados, tokens ou credenciais reais neste documento.

O Axios deverá utilizar uma base URL relativa em produção (por exemplo, `/api` ou o prefixo efetivamente utilizado pelo backend). Isso evita depender de um endereço de API diferente e reduz a necessidade de CORS entre frontend e backend.

O Express poderá servir os arquivos gerados pelo Vite a partir de `frontend/dist`. Também será necessário configurar o fallback para rotas do React Router sem interceptar indevidamente as rotas da API.

### 2.3 Isolamento do banco

- PostgreSQL deve aceitar conexões somente pelo loopback do próprio Redmi (localhost).
- A porta do PostgreSQL não deve ser publicada na rede Tailscale nem na rede Wi-Fi.
- O frontend nunca se conecta diretamente ao banco.
- Somente o backend utiliza `DATABASE_URL`.
- O acesso administrativo ao banco será feito localmente no servidor ou por um procedimento administrativo controlado, nunca expondo a porta do banco à internet.

### 2.4 Interface de rede do backend

Há duas possibilidades a avaliar:

1. Fazer o backend escutar somente no endereço Tailscale do Redmi, se a configuração e a estabilidade desse endereço forem adequadas.
2. Manter o backend em loopback e utilizar um recurso de proxy/encaminhamento privado do Tailscale, se compatível com o acesso HTTP do navegador e com os requisitos de segurança.

**Não usar `0.0.0.0` automaticamente.** Isso pode disponibilizar o serviço também em interfaces que não fazem parte da rede privada. Qualquer bind em todas as interfaces exige uma regra de firewall e testes explícitos para comprovar que o serviço não ficou acessível pela rede local ou por interfaces indesejadas.

---

## 3. Situação atual do repositório

A análise inicial da branch `main` identificou:

- Backend com Node.js, Express 5 e TypeScript.
- PostgreSQL e Prisma 7.
- Uso de `@prisma/adapter-pg` e `PrismaPg` no cliente Prisma.
- Frontend React + Vite + TypeScript.
- Axios configurado com `import.meta.env.VITE_API_URL`.
- Docker Compose voltado ao desenvolvimento local.
- Backend executado em desenvolvimento pelo Compose com `npm run dev`.
- Frontend executado pelo servidor de desenvolvimento Vite no Compose.
- Rotas da API agrupadas em `backend/src/routes/index.ts`.

Arquivos iniciais relevantes:

- `docker-compose.yml`
- `backend/package.json`
- `backend/prisma/schema.prisma`
- `backend/prisma.config.ts`
- `backend/src/app.ts`
- `backend/src/server.ts`
- `backend/src/shared/database/prisma.ts`
- `frontend/package.json`
- `frontend/vite.config.ts`
- `frontend/src/api/axios.ts`

A configuração atual do Docker Compose é de desenvolvimento e **não deve ser copiada diretamente para produção**. Ela utiliza servidor de desenvolvimento, volumes de código e portas de serviços para uso local.

### 3.1 Ponto de segurança já identificado

Na análise da `main`, foi encontrada a rota:

```ts
router.post('/first-user', usersController.createFirstUser);
```

O controller contém comentário indicando que essa rota existe para desenvolvimento e deve ser removida antes da liberação.

Antes de qualquer uso real, essa rota pública deverá ser removida ou substituída por um procedimento de bootstrap seguro, que não permita a criação pública de usuários privilegiados. A estratégia de criação inicial do administrador deverá ser definida e testada antes da implantação.

Também será necessário validar as variáveis obrigatórias no início do backend, especialmente `DATABASE_URL` e `JWT_SECRET`, sem registrar seus valores nos logs.

---

## 4. Estratégia de branches e ambientes

A intenção futura é manter a branch `main` como referência da versão estável implantada em produção.

O fluxo de trabalho proposto:

1. `main`: código aprovado e correspondente à versão de produção.
2. Criar uma branch específica para cada funcionalidade, correção, refatoração ou tarefa de infraestrutura.
3. Desenvolver e testar localmente usando Docker Compose e um banco de desenvolvimento.
4. Executar testes, lint/Knip quando aplicável e build de backend e frontend.
5. Abrir Pull Request para `main`, revisar o diff e validar os impactos.
6. Fazer merge somente depois da aprovação.
7. Implantar manualmente no servidor a versão aprovada da `main`.
8. Registrar qual commit está implantado e manter um procedimento de retorno à versão anterior.

Não é necessário criar uma branch permanente `develop neste momento. Branches temporárias podem seguir convenções como:

- `feat/nome-da-funcionalidade`
- `fix/nome-da-correcao`
- `refactor/nome-da-refatoracao`
- `chore/nome-da-tarefa`
- `docs/nome-da-documentacao`

### 4.1 Ambientes separados

| Item | Desenvolvimento | Produção |
|---|---|---|
| Código | Branch de trabalho | Commit aprovado da `main` |
| Backend | `npm run dev` | JavaScript compilado em `dist` |
| Frontend | Vite dev server | Arquivos compilados em `dist` |
| Banco | PostgreSQL de desenvolvimento | PostgreSQL separado no servidor |
| Configuração | `.env` local | Variáveis privadas no Redmi |
| Migrações | `prisma migrate dev` | `prisma migrate deploy` |
| Dados | Dados fictícios/de teste | Dados reais da EMEG |
| Logs | Desenvolvimento | Logs operacionais sem segredos |

Nunca apontar o ambiente de desenvolvimento para o banco de produção. Nunca copiar um `.env` com credenciais reais para o Git.

### 4.2 Não implantar diretamente uma branch de feature

Durante o laboratório, poderá ser necessário testar uma branch experimental no Redmi. Nesse caso:

- utilizar somente dados fictícios;
- identificar claramente o aparelho como laboratório;
- manter o banco de laboratório separado;
- não tratar esse deploy como produção;
- depois de validar, descartar ou integrar as alterações por Pull Request;
- somente implantar dados reais após a aprovação da arquitetura e da versão.

---

## 5. Etapa 0 — Preparação e inventário

Antes de instalar serviços:

1. Confirmar modelo exato do Redmi 14C, versão Android/HyperOS e quantidade de RAM física.
2. Verificar espaço livre e saúde do armazenamento.
3. Atualizar o sistema operacional e registrar a versão.
4. Confirmar que há fonte de energia confiável e carregador adequado.
5. Verificar a qualidade e estabilidade da conexão de internet no local onde o aparelho ficará.
6. Definir onde serão armazenados os backups externos.
7. Instalar o Termux por uma fonte oficial mantida pelo projeto, como F-Droid ou GitHub. Evitar versões antigas da Play Store.
8. Registrar as versões de Termux, Android, Node.js, PostgreSQL e Tailscale utilizadas nos testes.

**Critério para avançar:** inventário concluído, espaço suficiente, fonte de instalação confiável e local de operação definido.

---

## 6. Etapa 1 — Preparar o Termux

No Termux:

1. Atualizar os pacotes disponíveis.
2. Instalar ferramentas básicas de shell, Git, compilação e utilitários necessários.
3. Instalar uma versão de Node.js disponível e compatível com as dependências do projeto.
4. Instalar PostgreSQL pelo repositório de pacotes do Termux.
5. Não instalar tudo de uma vez sem registrar as versões e verificar o resultado de cada etapa.
6. Criar diretórios separados para código, dados do PostgreSQL, logs e backups temporários.
7. Evitar armazenar segredos dentro do repositório clonado.
8. Configurar permissões mínimas para os diretórios e arquivos de configuração.

Os comandos definitivos serão registrados depois de confirmar a versão do Android e os pacotes disponíveis no aparelho. Comandos de distribuições Linux convencionais não devem ser presumidos como equivalentes no Termux.

### Obstáculos possíveis

- Pacotes podem não estar disponíveis para a versão instalada do Termux.
- Dependências podem exigir compilação local.
- Versões de Node.js e bibliotecas podem diferir do ambiente Docker usado no desenvolvimento.
- Espaço de armazenamento pode ser consumido por dependências, logs e backups.
- Atualizações de pacotes podem alterar versões e comportamento.

**Critério para avançar:** Node.js, npm, Git e PostgreSQL instalados; versões registradas; ambiente consegue executar comandos básicos.

---

## 7. Etapa 2 — Validar PostgreSQL no Android

Antes de conectar o Blue Admin:

1. Inicializar o diretório de dados do PostgreSQL conforme as instruções do pacote Termux.
2. Iniciar o serviço.
3. Criar um usuário e uma base de laboratório com credenciais próprias.
4. Configurar o PostgreSQL para escutar somente em loopback.
5. Confirmar que a conexão local funciona.
6. Criar uma tabela simples, inserir registros e consultá-los.
7. Encerrar o processo de maneira controlada.
8. Iniciar novamente e confirmar que os dados persistiram.
9. Reiniciar o aparelho e verificar se o banco pode ser iniciado novamente.
10. Fazer um backup de teste e restaurá-lo em uma base separada.

Não reutilizar credenciais de desenvolvimento ou produção. Não expor a porta padrão do PostgreSQL para a rede.

### Obstáculos possíveis

- O pacote PostgreSQL do Termux pode ter diferenças em relação ao PostgreSQL do container Docker.
- Inicialização, caminhos e scripts de serviço são específicos do Termux.
- O Android pode encerrar o processo em segundo plano.
- Falta de espaço ou falha do armazenamento pode corromper ou impedir gravações.
- Encerrar o aplicativo ou o aparelho de forma abrupta pode interromper operações.

**Critério para avançar:** CRUD básico, persistência após reinício, backup e restauração testados e banco restrito a conexões locais.

---

## 8. Etapa 3 — Validar Prisma e dependências nativas

Esta é uma das etapas de maior risco técnico.

O projeto utiliza Prisma 7 e `@prisma/adapter-pg`. O uso do driver adapter é promissor, mas não significa que Android/Termux seja uma plataforma oficialmente suportada pelo Prisma.

Criar um projeto de laboratório separado do Blue Admin, com o menor schema possível, e seguir esta sequência:

1. Instalar as dependências do teste.
2. Configurar `prisma.config.ts` e `DATABASE_URL` para o PostgreSQL local.
3. Gerar o Prisma Client.
4. Aplicar uma migration de laboratório.
5. Executar uma consulta de leitura.
6. Executar uma criação, atualização e exclusão.
7. Encerrar e reiniciar o processo Node.js.
8. Repetir as consultas.
9. Testar o comportamento do client sob uso repetido e fechar conexões corretamente.

Depois, validar as dependências do backend real, especialmente:

- `@prisma/client` / client gerado e `@prisma/adapter-pg`;
- `pg`;
- `bcrypt`;
- bibliotecas de logging;
- bibliotecas que dependam de binários nativos ou APIs específicas do sistema operacional.

### 8.1 Prisma

Possíveis obstáculos:

- Prisma pode não declarar Android/Bionic como plataforma oficialmente suportada.
- O client gerado pode depender de componentes incompatíveis com a arquitetura/ABI do Android.
- A instalação ou geração pode falhar por binários, OpenSSL, libc ou dependências do ambiente.
- O driver adapter reduz a dependência do Query Engine Rust tradicional, mas não garante compatibilidade completa.
- A versão do Node.js e do Prisma precisa ser compatível.

Se houver falha, registrar o erro exato e investigar antes de alterar a arquitetura. Não atualizar Prisma ou trocar o adapter por tentativa e erro no projeto principal.

### 8.2 Bcrypt

O projeto utiliza `bcrypt`, que possui dependência nativa. No Android/Termux, o pacote pode não ter binário pré-compilado compatível e tentar compilar localmente.

Testar:

1. Instalação limpa da dependência.
2. Importação no Node.js.
3. Geração de hash.
4. Comparação de senha.
5. Reinicialização do processo e repetição.

Se não funcionar, avaliar a compilação no Termux ou uma alternativa compatível, considerando segurança, manutenção e compatibilidade com hashes existentes. Não trocar a biblioteca sem testar autenticação e migração de hashes.

**Critério para avançar:** Prisma executa operações reais no PostgreSQL e bcrypt consegue gerar/verificar hashes no próprio Redmi. Nenhuma incompatibilidade pode permanecer sem solução documentada.

---

## 9. Etapa 4 — Preparar o backend para produção local

Depois que as dependências funcionarem:

1. Clonar o repositório em uma pasta de laboratório.
2. Usar uma branch de teste, sem modificar diretamente a versão estável.
3. Instalar dependências com o lockfile e o comando apropriado do projeto.
4. Configurar variáveis de ambiente privadas.
5. Gerar o Prisma Client.
6. Compilar o TypeScript.
7. Executar migrations de produção em um banco de laboratório com `prisma migrate deploy`.
8. Iniciar o backend com o comando de produção (`node dist/server.js`, conforme o script atual).
9. Testar `/health` e `/health/db`.
10. Testar login e rotas protegidas.
11. Confirmar que erros internos não expõem stack traces ou segredos ao cliente.
12. Confirmar que logs não imprimem tokens, senhas ou a URL completa do banco.

### 9.1 Variáveis de ambiente

As variáveis devem ficar fora do Git e ter permissões restritas. Exemplos de nomes esperados:

- `NODE_ENV=production`
- `PORT`
- `DATABASE_URL`
- `JWT_SECRET`

Os valores reais não devem ser escritos neste documento, em commits, issues, screenshots ou logs.

O backend deve falhar na inicialização se uma variável obrigatória estiver ausente ou inválida. Não usar valores padrão inseguros para segredos.

### 9.2 Migrations

- Desenvolvimento: `prisma migrate dev`, somente no banco de desenvolvimento.
- Produção: `prisma migrate deploy`, após backup e revisão da migration.
- Não executar `prisma db push` no banco de produção.
- Não editar migrations já aplicadas.
- Não apagar ou recriar o banco de produção para corrigir um problema de migration.

**Critério para avançar:** build e execução de produção funcionam no Redmi, com banco de laboratório, health checks e autenticação validados.

---

## 10. Etapa 5 — Servir o frontend pelo Express

A intenção é manter frontend e backend na mesma origem HTTP.

1. Executar o build do frontend com Vite.
2. Copiar ou disponibilizar a pasta compilada `frontend/dist` no local definido para a implantação.
3. Configurar Express para servir os arquivos estáticos.
4. Configurar fallback do React Router para rotas de páginas.
5. Garantir que rotas da API e rotas inexistentes da API não retornem indevidamente o `index.html`.
6. Ajustar Axios para usar caminho relativo em produção.
7. Revisar variáveis `VITE_*): elas são incorporadas ao bundle e não podem conter segredos.
8. Testar login, navegação, carregamento de assets, atualização de página em rotas internas e todas as chamadas de API necessárias.
9. Verificar que o frontend não depende do servidor de desenvolvimento Vite em produção.

### Obstáculos possíveis

- Ordem incorreta dos middlewares pode fazer o fallback do React interceptar rotas da API.
- Caminhos absolutos de assets ou base URL do Vite podem quebrar ao servir em outra origem.
- Cache de arquivos estáticos pode manter bundle antigo após atualização.
- Uma configuração incorreta pode expor arquivos que não deveriam ser públicos.

**Critério para avançar:** frontend completo funciona pelo Express, com uma única origem e sem depender do Vite dev server.

---

## 11. Etapa 6 — Instalar e configurar a rede privada

Tailscale será utilizado inicialmente como ferramenta de laboratório.

1. Confirmar a disponibilidade de um cliente Tailscale compatível com o Android do Redmi.
2. Instalar o aplicativo oficial no Redmi.
3. Criar/usar uma tailnet de laboratório.
4. Instalar o cliente nos dispositivos de teste.
5. Autenticar os dispositivos com as contas apropriadas.
6. Ativar aprovação de novos dispositivos, quando disponível no plano/configuração.
7. Definir regras de acesso mínimas: somente os usuários/dispositivos necessários devem alcançar a porta HTTP do Blue Admin.
8. Não permitir acesso ao PostgreSQL pela rede Tailscale.
9. Testar a aplicação a partir de outra rede (por exemplo, dados móveis), e não somente pelo mesmo Wi-Fi.
10. Testar um dispositivo não autorizado e confirmar que ele não alcança a aplicação.
11. Testar remoção/revogação de um dispositivo autorizado.

### 11.1 Segurança da rede

- A rede privada reduz a exposição pública, mas não substitui a autenticação do Blue Admin.
- Manter JWT, autorização por usuário e validação das rotas.
- Usar regras de acesso restritivas e revisar permissões periodicamente.
- Não compartilhar uma conta administrativa entre todos os dispositivos.
- Não publicar a porta PostgreSQL.
- Não assumir que estar na tailnet significa que todos os serviços devem estar acessíveis.
- Se utilizar bind em `0.0.0.0`, comprovar por firewall e testes que o serviço não está acessível por interfaces não autorizadas.

### 11.2 Licença para uso comercial

Os planos gratuitos Personal do Tailscale e ZeroTier são destinados a uso pessoal/não comercial, conforme suas condições. Como o Blue Admin será utilizado pela EMEG, **não presumir que o plano gratuito Personal autoriza a operação comercial**.

Antes da produção, verificar os termos e preços vigentes. Avaliar também alternativas que permitam uso comercial sem custo recorrente, como uma solução autogerenciada baseada em WireGuard, ou um plano gratuito cujo contrato permita expressamente o uso pretendido.

A escolha definitiva da rede não deve ser feita apenas pela quantidade de dispositivos. Deve considerar licença, segurança, facilidade de administração e suporte.

**Critério para avançar:** dispositivos autorizados acessam a aplicação de outra rede; dispositivo não autorizado é bloqueado; PostgreSQL permanece inacessível pela rede; licença de produção foi verificada.

---

## 12. Etapa 7 — Processos e limitações do Android

Este é o maior risco operacional da proposta.

Android é um sistema móvel e pode encerrar processos em segundo plano para economizar bateria e memória. Termux não transforma o Android em uma distribuição Linux de servidor com garantias de disponibilidade.

Investigar e testar:

1. Remover o Termux das otimizações agressivas de bateria, conforme as opções disponíveis no aparelho.
2. Verificar permissões de execução em segundo plano e inicialização automática.
3. Avaliar o uso de Termux:Boot para iniciar scripts após reinicialização.
4. Avaliar `termux-wake-lock` para evitar suspensão profunda do processador quando necessário.
5. Criar scripts de inicialização separados para PostgreSQL e backend, respeitando a ordem: banco primeiro, API depois.
6. Criar um procedimento de parada controlada.
7. Verificar logs e saída dos processos.
8. Testar tela bloqueada por períodos prolongados.
9. Testar alternância entre Wi-Fi e dados móveis, perda e retorno da internet.
10. Reiniciar o Android e medir se os serviços retornam sem intervenção manual.
11. Testar o que acontece quando o Android encerra um processo.
12. Verificar consumo de RAM, armazenamento, bateria e temperatura.

Termux:Boot e wake lock podem ajudar, mas **não garantem que o Android nunca encerrará os processos**. Não considerar um processo em execução como prova de disponibilidade contínua.

### 12.1 Teste de estabilidade

Executar um período controlado de 24 a 72 horas, registrando:

- horário de início e fim;
- disponibilidade dos health checks;
- quedas de backend ou PostgreSQL;
- reinicializações do Android;
- perda de conectividade;
- memória disponível;
- temperatura e comportamento de carregamento;
- necessidade de intervenção manual.

Se houver encerramentos frequentes, aquecimento excessivo, instabilidade de armazenamento ou necessidade constante de intervenção, o Redmi não deverá ser usado como servidor de produção.

**Critério para avançar:** estabilidade documentada, recuperação após reinicialização e ausência de falhas críticas durante o período de teste. Um teste de 72 horas é apenas uma evidência inicial, não uma garantia de disponibilidade futura.

---

## 13. Etapa 8 — Backup, restauração e recuperação

Os dados da EMEG não podem depender de uma única cópia armazenada no Redmi.

Antes de produção:

1. Definir frequência de backup (proposta inicial: diário).
2. Gerar backup lógico do PostgreSQL com ferramenta apropriada, como `pg_dump`.
3. Salvar o arquivo em local separado do diretório de dados do banco.
4. Transferir automaticamente ou por rotina controlada para outro equipamento ou armazenamento externo.
5. Proteger os backups com permissões e, quando aplicável, criptografia.
6. Definir retenção (diários e cópias periódicas).
7. Monitorar falhas de backup.
8. Fazer teste de restauração em uma base separada.
9. Documentar o procedimento de recuperação.
10. Manter cópia das variáveis e instruções necessárias para reconstruir o ambiente, sem guardar segredos em texto aberto.

O backup só é considerado válido depois de uma restauração testada. Sincronização de arquivos do diretório de dados enquanto PostgreSQL está em execução não substitui um backup consistente.

### Recuperação mínima

Deve ser possível:

- instalar Termux/PostgreSQL em outro equipamento compatível ou ambiente Linux;
- restaurar o backup;
- instalar a versão correspondente do backend;
- configurar segredos novos quando necessário;
- iniciar a API e validar os dados.

**Critério para avançar:** backup externo automático ou repetível e restauração comprovada em outro ambiente.

---

## 14. Etapa 9 — Deploy manual e atualização

Depois da aprovação dos testes, o deploy deve ser repetível e documentado.

Fluxo proposto:

1. Fazer merge da alteração aprovada na `main`.
2. Registrar o SHA do commit que será implantado.
3. Fazer backup do banco de produção.
4. Confirmar que o backup terminou e está íntegro.
5. Colocar a aplicação em manutenção ou impedir novas operações durante uma atualização que exija isso.
6. Obter o código da versão aprovada.
7. Instalar dependências de acordo com o lockfile.
8. Gerar Prisma Client.
9. Executar `prisma migrate deploy` após revisar a migration.
10. Compilar o backend.
11. Compilar o frontend.
12. Reiniciar os processos na ordem correta.
13. Verificar health checks, login, leitura e gravação.
14. Registrar o commit implantado e o resultado da implantação.
15. Se houver falha, interromper novas operações e seguir o procedimento de recuperação/rollback.

Não executar deploy automaticamente a cada push. A implantação só deve ocorrer após revisão e aprovação explícita.

### Rollback

Voltar o código para o commit anterior pode ser possível, mas voltar o banco nem sempre é simples. Uma migration pode alterar ou remover dados. Por isso:

- revisar migrations antes de aplicar;
- preferir alterações compatíveis com a versão anterior quando possível;
- fazer backup antes de migrations;
- nunca presumir que trocar o código desfaz uma migration;
- definir restauração do banco como parte do plano de rollback quando necessário.

---

## 15. Riscos e obstáculos consolidados

| Risco | Impacto possível | Como validar ou reduzir |
|---|---|---|
| Prisma/Android não suportado oficialmente | Backend não inicia ou falha em runtime | Prova de conceito isolada no Termux |
| Dependência nativa do bcrypt | Instalação/login falha | Testar instalação, hash e compare |
| Android encerra processos | Sistema fica indisponível | Exceções de bateria, Boot, wake lock e teste prolongado |
| Reinicialização do aparelho | Serviços não voltam | Scripts de inicialização e teste real |
| Falta de energia/internet | Acesso remoto interrompido | Energia estável e conexão confiável |
| Armazenamento do celular falha | Perda ou corrupção de dados | Backup externo e teste de restauração |
| Aquecimento/uso contínuo | Desempenho reduzido ou dano ao aparelho | Monitoramento e teste de carga/temperatura |
| Rede privada mal configurada | Acesso indevido ou bloqueio de usuários | ACLs restritivas e testes com dispositivo não autorizado |
| Plano gratuito não permite uso comercial | Violação dos termos ou necessidade de pagamento | Conferir licença antes da produção |
| Atualização de dependências | Incompatibilidade no servidor | Lockfile, versões registradas e deploy controlado |
| Frontend/API em origens diferentes | CORS e autenticação mais complexos | Servir frontend e API pela mesma origem |
| Falha em migration | Indisponibilidade ou perda de dados | Backup, revisão e `migrate deploy` |
| Redmi como ponto único de falha | Toda a aplicação fica indisponível | Plano de recuperação e migração para outro hardware |

---

## 16. Critérios de aprovação para produção

O ambiente somente poderá ser considerado candidato à produção quando todos os itens abaixo forem verdadeiros:

- [ ] Prisma Client gera e executa consultas no Termux.
- [ ] PostgreSQL persiste os dados após reinicialização.
- [ ] `bcrypt` funciona e o login real foi validado.
- [ ] Backend compila e inicia em modo produção.
- [ ] Frontend compilado é servido pelo Express.
- [ ] Rotas do React Router e da API funcionam corretamente.
- [ ] Endpoint público de criação inicial de usuário foi removido ou protegido por bootstrap seguro.
- [ ] Segredos estão fora do Git e validados na inicialização.
- [ ] PostgreSQL aceita somente conexões locais.
- [ ] A rede privada permite acesso apenas aos dispositivos/identidades autorizados.
- [ ] O uso comercial da solução de rede está autorizado pelos termos do plano escolhido.
- [ ] O teste de estabilidade foi concluído e documentado.
- [ ] Serviços conseguem iniciar novamente após reinicialização.
- [ ] Backups externos estão funcionando.
- [ ] Restauração de backup foi testada em outro ambiente.
- [ ] Processo de atualização e rollback está documentado.
- [ ] Há um plano de contingência caso o Redmi fique indisponível.

Um item crítico pendente significa que a arquitetura ainda não está aprovada para dados reais.

---

## 17. Plano de contingência e evolução

O Redmi é o primeiro equipamento de laboratório, não uma decisão definitiva de hardware.

Se o Android apresentar limitações, o mesmo desenho poderá ser migrado para:

- notebook antigo;
- mini PC;
- computador dedicado;
- servidor Linux de baixo consumo;
- VPS, caso o custo e a necessidade justifiquem.

A rede privada pode continuar sendo utilizada mesmo depois da troca de hardware. O importante é manter a separação entre aplicação, banco de dados e camada de conectividade.

Se o número de usuários, a necessidade de disponibilidade ou o volume de dados crescer, reavaliar o hardware, os backups, monitoramento e hospedagem antes de escalar.

---

## 18. Referências oficiais para consulta

As instruções e limites podem mudar. Consultar a documentação oficial antes de executar comandos ou tomar decisões de licença.

- Termux — projeto e instalação: https://termux.dev/
- Termux — repositório e documentação: https://github.com/termux/termux-app
- Termux:Boot: https://github.com/termux/termux-boot
- Termux:API e utilitários: https://github.com/termux/termux-api
- Tailscale — documentação: https://tailscale.com/docs
- Tailscale — preços e condições: https://tailscale.com/pricing
- Tailscale — controles de acesso: https://tailscale.com/docs/features/access-control
- ZeroTier — preços e condições: https://www.zerotier.com/pricing/
- Prisma — sistemas operacionais suportados: https://www.prisma.io/docs/orm/reference/system-requirements
- Prisma — driver adapters: https://www.prisma.io/docs/orm/overview/databases/database-drivers
- Prisma — migrations em produção: https://www.prisma.io/docs/orm/prisma-migrate/workflows/development-and-production
- Node.js — releases: https://nodejs.org/en/about/previous-releases
- PostgreSQL — documentação: https://www.postgresql.org/docs/
- bcrypt — projeto e instalação: https://github.com/kelektiv/node.bcrypt.js

---

## 19. Registro de execução

Atualizar esta seção durante o laboratório. Não marcar etapas como concluídas sem registrar o resultado.

| Etapa | Status | Data | Observações |
|---|---|---|---|
| 0. Inventário do aparelho | Pendente | — | Confirmar Android/HyperOS, RAM, armazenamento e energia |
| 1. Preparar Termux | Pendente | — | Registrar versões e pacotes |
| 2. PostgreSQL | Pendente | — | Testar persistência, backup e restauração |
| 3. Prisma e dependências nativas | Pendente | — | Testar PrismaPg e bcrypt |
| 4. Backend produção | Pendente | — | Build, migrations, health checks e login |
| 5. Frontend no Express | Pendente | — | Mesma origem e rotas |
| 6. Rede privada | Pendente | — | Acesso autorizado e bloqueio de terceiros |
| 7. Estabilidade Android | Pendente | — | Teste de 24–72 horas |
| 8. Backup e recuperação | Pendente | — | Restaurar em outro ambiente |
| 9. Deploy e rollback | Pendente | — | Documentar procedimento repetível |

**Decisão atual:** prosseguir somente com laboratório e dados fictícios. A arquitetura Termux + Tailscale ainda não está aprovada para produção na EMEG.
