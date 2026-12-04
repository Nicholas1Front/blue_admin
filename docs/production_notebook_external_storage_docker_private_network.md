# Ambiente de produção local — Notebook + armazenamento externo + Docker + rede privada

> **Status:** proposta de arquitetura / planejamento. Ainda não aprovada para uso com dados reais da EMEG.
>
> **Objetivo:** utilizar o notebook como servidor sob demanda do Blue Admin. O código, os dados persistentes do Docker e os arquivos operacionais deverão ocupar prioritariamente um HD/SSD externo. Ao conectar a unidade e executar um único comando, o ambiente verifica a versão aprovada no GitHub, atualiza quando necessário, inicia os serviços e disponibiliza a aplicação aos dispositivos autorizados por uma rede privada (Tailscale ou ZeroTier).
>
> **Importante:** este documento descreve o desenho e os critérios de validação. Não significa que a implantação já esteja configurada ou testada.

---

## 1. Contexto e requisitos

A EMEG precisa de uma implantação de baixo custo, acessível de diferentes locais, com poucos usuários simultâneos (aproximadamente dois ou três) e sem depender de uma hospedagem pública paga neste primeiro momento.

O notebook Windows já disponível será utilizado como servidor quando necessário. A mídia externa será conectada antes da inicialização e removida somente depois do encerramento correto dos serviços.

Requisitos principais:

- manter o custo recorrente o mais próximo possível de zero;
- permitir acesso remoto por uma rede privada;
- evitar ocupar desnecessariamente o SSD interno de 256 GB;
- armazenar código, dependências/builds, dados persistentes do PostgreSQL e arquivos enviados pelo sistema no armazenamento externo, sempre que tecnicamente viável;
- automatizar a atualização a partir da branch estável `main`;
- iniciar frontend, backend e banco por um comando;
- preservar os dados ao parar, desligar ou migrar o ambiente;
- permitir trocar a mídia externa ou o notebook sem reconstruir o sistema do zero;
- manter desenvolvimento e produção separados.

### Limite de disponibilidade

Este desenho é um servidor sob demanda, não uma hospedagem 24 horas. O Blue Admin ficará indisponível quando o notebook estiver desligado, sem energia, sem internet, ou quando a mídia externa não estiver conectada. O acesso remoto depende também de o cliente da rede privada estar ativo nos dispositivos autorizados.

---

## 2. Arquitetura proposta

```text
GitHub — branch main (código revisado/aprovado)
                    |
                    | git fetch / atualização controlada
                    v
          Notebook Windows da EMEG
          - PowerShell: start-production.ps1
          - Docker Desktop + WSL 2
          - Cliente Tailscale ou ZeroTier
                    |
                    | USB 3.x
                    v
          HD/SSD externo (ex.: unidade X:)
          - repositório / código
          - builds e dependências
          - dados persistentes Docker
          - uploads/anexos
          - backups locais
                    |
                    v
             Docker Compose produção
             - PostgreSQL
             - Backend Express
             - Frontend compilado
                    |
                    v
          Endereço privado do notebook
                    |
           Rede privada autorizada
             /        |        \
         Notebook   Celular   Outro dispositivo
```

A rede privada fornece conectividade entre os dispositivos. Ela não hospeda a aplicação e não substitui autenticação, autorização e controle de sessão do Blue Admin.

O PostgreSQL não deverá ser acessível diretamente pela rede privada. Somente o backend terá acesso ao banco, pela rede interna do Docker.

---

## 3. Organização do armazenamento externo

### 3.1 Não criar partições físicas por finalidade

A proposta inicial é utilizar uma única partição no HD/SSD externo e separar os conteúdos por diretórios. Isso evita reservar espaço fixo para uma área que talvez cresça mais que outra e facilita a cópia/migração para uma unidade maior.

Exemplo ilustrativo, com a letra da unidade definida durante a configuração:

```text
X:\
└── blue-admin-server\
    ├── app\
    │   ├── backend\
    │   ├── frontend\
    │   ├── docker-compose.prod.yml
    │   └── scripts\
    ├── docker-data\
    │   └── (imagem de dados do Docker Desktop / volumes)
    ├── uploads\
    ├── backups\
    │   ├── database\
    │   └── files\
    ├── logs\
    └── config\
        └── (arquivos privados, fora do Git)
```

Os nomes e caminhos finais serão definidos durante a implementação. A letra da unidade deve ser fixa no Windows (por exemplo, atribuir `X:` pelo Gerenciamento de Disco) para que os scripts e caminhos do Compose não mudem a cada conexão.

Não colocar `.env`, JWT secrets, senhas ou tokens no repositório Git. A pasta de configuração privada deve ter permissões restritas e não ser compartilhada no GitHub.

### 3.2 Docker Desktop e o armazenamento do PostgreSQL

Há um ponto técnico que precisa ser validado antes de considerar o requisito de armazenamento atendido:

**Colocar o repositório no HD externo não significa que os volumes do Docker também estarão nele.** No Windows, o Docker Desktop com WSL 2 armazena imagens, containers e volumes em uma imagem de disco Linux própria. Por padrão, esse armazenamento fica no disco interno do computador.

A documentação do Docker Desktop informa que o local da imagem de disco pode ser alterado em `Settings → Resources → Advanced → Disk image location`. Portanto, uma possibilidade é direcionar a imagem de dados do Docker Desktop para uma pasta no HD/SSD externo. Os volumes nomeados do Compose — incluindo o volume PostgreSQL — passam a residir no armazenamento gerenciado pelo Docker nessa imagem.

Referências:
- Docker Desktop com WSL 2: https://docs.docker.com/desktop/features/wsl/
- Configurações do Docker Desktop / localização da imagem de disco: https://docs.docker.com/desktop/settings-and-maintenance/settings/
- Backup e restauração dos dados do Docker Desktop: https://docs.docker.com/desktop/settings-and-maintenance/backup-and-restore/

Essa configuração deve ser testada com a versão instalada do Docker Desktop e com a unidade externa escolhida. Não mover manualmente arquivos VHDX pelo Explorador de Arquivos. Usar a configuração do próprio Docker Desktop e validar o caminho efetivo após reiniciar.

Alternativa a avaliar: utilizar um bind mount para uma pasta externa específica do PostgreSQL. Essa alternativa pode ter diferenças de desempenho, permissões e comportamento de filesystem entre Windows, WSL 2 e Docker. Não será adotada sem teste de persistência, reinicialização, backup e restauração.

**Critério obrigatório:** antes de guardar dados reais, comprovar que o diretório/volume real do PostgreSQL está no armazenamento externo escolhido e que os dados persistem após parar o Docker, desligar o notebook e reconectar a unidade.

### 3.3 A unidade externa deve estar conectada antes do Docker

O script de inicialização deverá conferir:

- se a unidade esperada está conectada;
- se o diretório raiz esperado existe;
- se os diretórios necessários estão disponíveis;
- se há espaço livre suficiente;
- se o Docker Desktop está usando a localização configurada.

Se a unidade não estiver presente, o script deverá parar com mensagem clara. Não iniciar PostgreSQL usando um volume vazio ou um caminho alternativo no disco interno por engano.

---

## 4. Dimensionamento inicial: 320 GB ou 500 GB

As capacidades anunciadas pelos fabricantes são decimais. O espaço apresentado pelo sistema operacional será menor (por exemplo, um dispositivo anunciado como 500 GB aparece com aproximadamente 465 GiB antes de considerar formatação e outros fatores).

Estimativa de planejamento, não uma quota fixa:

| Área | Reserva inicial sugerida | Observação |
|---|---:|---|
| Docker Desktop: imagens, camadas, volumes e cache | 60–100 GB | Pode crescer com builds e imagens antigas |
| Repositório, dependências e builds | 10–25 GB | Inclui `node_modules` e artefatos de build |
| PostgreSQL | 5–20 GB inicialmente | Cresce conforme o uso; monitorar |
| Uploads e anexos | 20–60 GB | Depende de fotos, PDFs e documentos |
| Backups | 30–60 GB | Ajustar à frequência e retenção |
| Logs e arquivos operacionais | 2–5 GB | Implementar rotação |
| Espaço livre para crescimento | pelo menos 15–20% | Não preencher a unidade até o limite |

As faixas não devem ser somadas como partições rígidas. São referências para planejar o espaço e acompanhar o consumo.

### Recomendação de compra

- **128 GB:** não recomendado para a finalidade de servidor e retenção de backups por 1–2 anos.
- **320 GB:** pode atender uma implantação pequena, desde que uploads e backups sejam controlados e imagens antigas do Docker sejam limpas com cuidado.
- **500 GB:** opção recomendada para reduzir a necessidade de trocar de unidade no curto prazo.
- **1 TB:** só se a diferença de preço for pequena ou se houver expectativa de armazenar muitas fotos e documentos.

Se a diferença de preço entre 320 GB e 500 GB for pequena, escolher 500 GB. Se 320 GB for significativamente mais barato, pode ser usado inicialmente, desde que haja monitoramento e backups independentes.

A unidade externa não deve ser a única cópia dos dados. Backups importantes precisam ser copiados para outro dispositivo ou local físico.

---

## 5. Serviços e responsabilidades

### 5.1 Notebook Windows

Responsável por:

- executar Docker Desktop;
- executar o script de inicialização e atualização;
- executar o cliente Tailscale ou ZeroTier;
- manter o serviço disponível enquanto estiver ligado;
- controlar firewall e interfaces de rede;
- executar os procedimentos de backup e encerramento.

### 5.2 Docker Compose de produção

Criar um arquivo separado, por exemplo `docker-compose.prod.yml`, sem alterar o fluxo atual de desenvolvimento.

Serviços esperados:

1. **PostgreSQL:** banco persistente, sem porta publicada para a rede local ou privada.
2. **Backend:** aplicação Express compilada, com acesso ao PostgreSQL pela rede interna Docker.
3. **Frontend:** build de produção do React/Vite servido pelo backend ou por um proxy reverso. Preferencialmente uma única origem HTTP.

O frontend e a API devem ser acessíveis pelo mesmo host/porta sempre que possível:

```text
http://<ip-privado-do-notebook>:<porta>/
http://<ip-privado-do-notebook>:<porta>/<prefixo-da-api>
```

O prefixo real da API deverá respeitar as rotas já existentes no projeto. O frontend não deve utilizar o servidor de desenvolvimento Vite em produção.

### 5.3 Persistência

- PostgreSQL: volume persistente localizado no armazenamento externo por meio da configuração validada do Docker Desktop.
- Uploads: diretório persistente no armazenamento externo, montado no container do backend.
- Backups: diretório externo separado dos dados ativos do PostgreSQL.
- Código e builds: repositório clonado na unidade externa.
- Segredos: configuração privada fora do repositório e com permissões restritas.

Não utilizar `docker compose down -v` como procedimento normal de parada: a opção `-v` remove volumes e pode apagar dados persistentes.

---

## 6. Fluxo de inicialização com um comando

O objetivo é executar um comando no PowerShell depois de conectar a unidade, por exemplo:

```powershell
.\start-production.ps1
```

O script será implementado em etapas e deverá executar verificações antes de qualquer alteração.

### 6.1 Sequência planejada

1. Verificar se a unidade externa está conectada e corresponde ao caminho esperado.
2. Verificar espaço livre, diretórios, arquivos de configuração e permissões.
3. Verificar se Docker Desktop está instalado e iniciado.
4. Verificar se o Docker Engine responde.
5. Verificar se o cliente da rede privada está instalado/autenticado e conectado.
6. Verificar a conectividade com GitHub.
7. Verificar se o repositório local está na branch esperada (`main`) e sem alterações locais não previstas.
8. Executar `git fetch origin`.
9. Comparar o commit local com `origin/main`.
10. Se houver atualização aprovada, atualizar por fast-forward; não sobrescrever alterações locais.
11. Instalar dependências de forma reproduzível com `npm ci` quando os lockfiles mudarem ou quando a imagem for reconstruída conforme o Dockerfile.
12. Gerar os builds/imagens de produção.
13. Executar backup do banco antes de uma migration que altere o schema.
14. Aguardar o PostgreSQL ficar saudável.
15. Executar `prisma migrate deploy` como etapa controlada.
16. Iniciar/recriar backend e frontend.
17. Aguardar os health checks.
18. Testar a rota de saúde do backend e a disponibilidade do frontend.
19. Mostrar o endereço privado e o commit implantado.
20. Registrar logs da execução sem imprimir segredos.

### 6.2 Regras de atualização

- Implantar somente a branch `main`, depois de revisão e merge.
- Não implantar automaticamente branches de feature.
- Não executar `git pull` cegamente: usar `fetch`, verificar estado e atualizar somente se for possível avançar com segurança.
- Se houver alterações locais, parar e pedir análise; não descartar arquivos com `reset --hard` automaticamente.
- Usar lockfiles e `npm ci`, não atualizar versões de dependências implicitamente.
- Só reconstruir o que for necessário, mas não sacrificar consistência para economizar alguns segundos.
- Guardar o SHA do commit implantado.
- Se GitHub estiver indisponível, oferecer a opção de iniciar a última versão local já validada, deixando claro que ela pode estar desatualizada.
- Se build ou health check falhar, não declarar a implantação concluída.
- Não aplicar migration sem backup e sem a estratégia de recuperação definida.
- A atualização do código não deve apagar banco, uploads ou backups.

### 6.3 Rollback

Manter identificada a última versão de código funcional. O rollback de código não desfaz automaticamente migrations do banco.

Antes de uma migration:
- fazer backup do banco;
- revisar a migration;
- preferir alterações compatíveis com a versão anterior;
- definir o que fazer se a nova versão falhar.

Não executar restauração destrutiva automaticamente. A recuperação deverá ser um procedimento explícito e documentado.

---

## 7. Acesso pela rede privada

Tailscale ou ZeroTier será responsável por conectar o notebook aos dispositivos autorizados.

Fluxo esperado:

1. O notebook inicia e conecta à rede privada.
2. Os dispositivos autorizados também conectam à mesma rede.
3. O usuário abre no navegador o endereço privado do notebook e a porta HTTP escolhida.
4. O frontend carrega e consome a API pela mesma origem.
5. O backend acessa PostgreSQL somente pela rede interna do Docker.

Regras:

- não expor PostgreSQL;
- não abrir portas no roteador para a internet;
- configurar firewall para limitar a porta HTTP à interface/rede privada quando possível;
- configurar política de acesso mínima na rede privada;
- aprovar somente dispositivos e usuários necessários;
- revogar dispositivos perdidos ou não autorizados;
- manter login, JWT e autorização próprios do Blue Admin;
- verificar se o plano escolhido permite o uso comercial pretendido pela EMEG. Não presumir que um plano pessoal gratuito autoriza uso comercial.

### Endereço e estabilidade

O IP privado ou nome DNS do notebook deverá ser registrado após a configuração. O endereço real não deve ser escrito no repositório público. Se a solução escolhida oferecer nome DNS estável, avaliar seu uso para evitar depender de um IP memorizado.

A disponibilidade depende de notebook ligado, internet funcional, Docker ativo, mídia conectada e cliente da rede privada conectado.

---

## 8. Encerramento correto

Antes de remover a unidade externa:

1. Avisar os usuários e encerrar operações.
2. Executar o script de parada.
3. Parar frontend e backend.
4. Encerrar PostgreSQL de forma controlada.
5. Confirmar que os containers foram parados.
6. Desconectar o Docker Desktop completamente se a imagem de dados do Docker estiver localizada na unidade externa.
7. Confirmar que não há processo usando a unidade.
8. Usar a opção de remoção segura do Windows.
9. Só então desconectar fisicamente o HD/SSD.

Nunca remover o dispositivo enquanto PostgreSQL ou Docker estiverem gravando dados.

O script de parada não deve remover volumes. O comando de encerramento será equivalente a `docker compose -f docker-compose.prod.yml stop` ou `down` sem `-v`, conforme a estratégia validada.

---

## 9. Migração futura para outro HD/SSD ou notebook

A arquitetura deverá evitar dependência de uma unidade específica. A letra do disco e os caminhos serão configuráveis, e os dados terão procedimento de backup/restauração.

### 9.1 Troca da mídia externa mantendo o mesmo notebook

1. Conectar a unidade antiga e iniciar o ambiente.
2. Fazer backup lógico do PostgreSQL com `pg_dump` (formato apropriado, por exemplo custom).
3. Fazer backup dos uploads/anexos.
4. Salvar o SHA do commit implantado e a versão dos arquivos Compose/Dockerfile.
5. Salvar cópia protegida da configuração necessária, sem colocar segredos no Git.
6. Parar os containers e encerrar Docker Desktop corretamente.
7. Copiar o repositório e arquivos estáticos/configurações não secretas para a nova unidade, ou clonar novamente a versão estável da `main`.
8. Configurar a nova letra/caminho e a localização do disco de dados do Docker Desktop.
9. Reconstruir imagens a partir do código e dos Dockerfiles.
10. Criar volumes vazios no novo ambiente.
11. Restaurar o banco a partir do backup lógico.
12. Restaurar uploads.
13. Aplicar/validar migrations conforme a versão restaurada.
14. Iniciar o ambiente e executar testes funcionais.
15. Manter a unidade antiga intacta até confirmar que a nova está funcionando e que os backups são válidos.

**Não copiar o diretório de dados do PostgreSQL enquanto o banco estiver em execução.** Para migração entre ambientes, preferir backup lógico e restauração. Copiar a imagem VHDX do Docker Desktop é uma possibilidade de recuperação/migração do ambiente Docker inteiro, mas não substitui o backup independente do banco e dos uploads.

### 9.2 Troca do notebook

1. Instalar Windows, atualizações e Docker Desktop no novo notebook.
2. Configurar Docker Desktop com a localização de dados escolhida.
3. Instalar e autenticar o cliente da rede privada.
4. Conectar o armazenamento externo.
5. Obter o repositório e os arquivos de configuração.
6. Criar os containers e volumes.
7. Restaurar o PostgreSQL e os uploads a partir de backups.
8. Validar variáveis de ambiente, secrets e autenticação.
9. Configurar o firewall.
10. Validar acesso a partir de um dispositivo remoto.
11. Ajustar o nome/IP privado ou DNS usado pelos dispositivos, se necessário.

### 9.3 Por que não depender apenas de clonar o GitHub?

O GitHub contém o código versionado, mas não contém automaticamente:
- dados do PostgreSQL;
- documentos enviados pelos usuários;
- segredos e variáveis de ambiente;
- arquivos de backup;
- dados persistentes dos volumes Docker.

Por isso, a migração precisa combinar código versionado + configuração protegida + backup do banco + backup dos arquivos enviados.

---

## 10. Backup e proteção dos dados

A unidade externa que executa o servidor não pode ser a única cópia dos dados.

Plano inicial a definir:
- backup diário do PostgreSQL;
- backup dos uploads, com frequência compatível com o volume de alterações;
- retenção de cópias diárias e periódicas;
- cópia para outro dispositivo ou local físico;
- criptografia dos backups que contenham dados de clientes;
- teste periódico de restauração;
- alerta/log quando uma rotina falhar.

O backup só será considerado confiável após restauração testada em uma base separada ou em outro equipamento.

Não fazer backup consistente copiando a pasta ativa de dados do PostgreSQL enquanto o container estiver em execução.

---

## 11. Segurança e itens obrigatórios antes de produção

- [ ] Remover ou proteger adequadamente a rota pública de criação inicial de usuário (`/first-user`) identificada na análise anterior.
- [ ] Validar variáveis obrigatórias na inicialização, especialmente `DATABASE_URL` e `JWT_SECRET`.
- [ ] Manter segredos fora do Git.
- [ ] Não publicar a porta PostgreSQL.
- [ ] Limitar o acesso HTTP à rede privada por firewall e políticas da solução escolhida.
- [ ] Manter autenticação e autorização do Blue Admin.
- [ ] Verificar condições de uso comercial de Tailscale/ZeroTier.
- [ ] Utilizar migrations de produção com `prisma migrate deploy`.
- [ ] Fazer backup antes de migrations.
- [ ] Manter backups em outro dispositivo/local.
- [ ] Testar restauração.
- [ ] Testar inicialização com GitHub indisponível.
- [ ] Testar atualização com build com falha.
- [ ] Testar parada e reinicialização do notebook.
- [ ] Testar desconexão/reconexão da unidade somente após parada correta.
- [ ] Confirmar que volumes do Docker e PostgreSQL estão realmente no armazenamento externo.
- [ ] Testar acesso remoto a partir de outra rede.
- [ ] Testar bloqueio de dispositivo não autorizado.
- [ ] Documentar o procedimento de rollback e migração.

---

## 12. Plano de implementação

A implementação será gradual e não deverá alterar o ambiente de desenvolvimento existente sem necessidade.

| Etapa | Entrega | Status |
|---|---|---|
| 0 | Escolher e comprar HD/SSD externo; definir letra fixa e filesystem | Pendente |
| 1 | Confirmar versão do Windows, Docker Desktop, WSL 2 e localização de dados | Pendente |
| 2 | Preparar estrutura de pastas e configuração privada | Pendente |
| 3 | Criar Dockerfile de produção e Compose separado | Pendente |
| 4 | Configurar persistência externa de PostgreSQL e uploads | Pendente |
| 5 | Ajustar frontend/API para mesma origem em produção | Pendente |
| 6 | Criar script PowerShell de verificação, atualização e inicialização | Pendente |
| 7 | Criar script de encerramento seguro | Pendente |
| 8 | Configurar Tailscale ou ZeroTier e firewall | Pendente |
| 9 | Testar deploy, atualização, falha, rollback e reinicialização | Pendente |
| 10 | Configurar backup externo e testar restauração | Pendente |
| 11 | Validar migração para outra mídia e/ou notebook | Pendente |
| 12 | Revisar segurança e aprovar uso com dados reais | Pendente |

Cada etapa deve ser concluída e registrada antes de avançar para a seguinte. A implementação deve preservar o Compose de desenvolvimento e os módulos existentes.

---

## 13. Critérios para considerar o ambiente aprovado

O ambiente só poderá ser utilizado com dados reais quando:

- o armazenamento externo estiver configurado e validado;
- o PostgreSQL persistir corretamente nesse armazenamento;
- o script de inicialização detectar a unidade ausente e não iniciar em caminho incorreto;
- atualização da `main` for controlada e registrar o commit implantado;
- build e health checks forem executados;
- o sistema funcionar após desligamento e reinicialização;
- frontend e API estiverem acessíveis pela rede privada;
- PostgreSQL não estiver exposto aos dispositivos clientes;
- autenticação, firewall e regras de rede estiverem validados;
- backup e restauração tiverem sido testados;
- a troca de mídia tiver sido simulada;
- o procedimento de parada segura estiver documentado;
- os riscos de notebook desligado, internet indisponível e mídia externa desconectada forem aceitos pela EMEG.

**Decisão atual:** prosseguir com a preparação e testes em ambiente de laboratório. Não utilizar dados reais da EMEG até concluir os critérios de aprovação.

---

## 14. Referências oficiais

- Docker Desktop — WSL 2: https://docs.docker.com/desktop/features/wsl/
- Docker Desktop — configurações e localização da imagem de disco: https://docs.docker.com/desktop/settings-and-maintenance/settings/
- Docker Desktop — backup e restauração: https://docs.docker.com/desktop/settings-and-maintenance/backup-and-restore/
- Docker Compose — documentação: https://docs.docker.com/compose/
- Git — documentação: https://git-scm.com/docs
- npm ci: https://docs.npmjs.com/cli/commands/npm-ci
- Prisma — migrations em desenvolvimento e produção: https://www.prisma.io/docs/orm/prisma-migrate/workflows/development-and-production
- PostgreSQL — documentação: https://www.postgresql.org/docs/
- Tailscale — documentação: https://tailscale.com/docs
- Tailscale — preços e condições: https://tailscale.com/pricing
- ZeroTier — preços e condições: https://www.zerotier.com/pricing/
