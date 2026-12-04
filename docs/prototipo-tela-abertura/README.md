# Proposta: tela de abertura com acesso ao login

**Status:** aprovada e implementada em 04/12/2026, na branch `feat/tela-abertura` · **Protótipo:** [index.html](index.html)

> A implementação está em `frontend/src/features/landing/`. Veja "Como ficou na implementação", no fim deste documento.

Hoje, quem acessa o endereço do sistema cai direto na tela de login. Quem ainda não é cliente não tem o que ver. A proposta é uma tela de abertura para o visitante, com um **ícone de usuário no topo que leva ao login**. Para quem já usa o sistema, nada muda: com sessão ativa, o endereço continua abrindo o painel.

## Como ver o protótipo

- Abra o [index.html](index.html) no navegador com um duplo clique. É um arquivo único, funciona sem internet e não altera nada no sistema.
- O **ícone de usuário** no topo e o botão "Já sou cliente" levam à tela de login simulada. "Voltar ao início" faz o caminho de volta.
- Os **marcadores amarelos numerados** indicam onde está cada sugestão. Clique em um deles, ou no botão **Sugestões** no canto inferior direito, para ler a explicação.
- O botão da lua troca entre o tema claro e o escuro. Reduza a janela para ver a versão de celular: nela, o ícone de usuário continua visível.

As cores, a fonte, o raio dos cantos, as sombras e os ícones são os do sistema, tirados de `frontend/src/index.css` e do `lucide-react`.

## O que a análise da home do uCondo mostrou

Um especialista de UX analisou somente a página inicial de www.ucondo.com.br. Aproveitamos os **padrões** que funcionam, mas não copiamos textos, marca, cores nem layout.

**O que funciona lá e aproveitamos:**
- O login fica sempre visível no topo, e há caminhos separados para quem já é cliente e para quem quer conhecer.
- A página fala com cada perfil (síndico, administradora, morador) com benefícios concretos.
- As funcionalidades aparecem agrupadas por tema.
- Há uma seção de dúvidas frequentes que responde às objeções de quem ainda está decidindo.

**O que não funciona lá e evitamos:**
- Um bloco secundário aparece antes da proposta principal, e há mais de seis chamadas diferentes ("Saiba mais", "Demonstração", "Explore a solução"…), o que dilui a decisão.
- O menu tem dezenas de itens e a página repete conteúdo.
- O formulário de contato é longo.
- Há inconsistências de texto (o mesmo número aparece descrito de dois jeitos).

## As 10 sugestões

| # | Sugestão | Por quê | Base no nosso sistema |
|---|---|---|---|
| 1 | **Ícone de usuário no topo leva ao login** | Foi o pedido. Só o ícone, sem rótulo, em qualquer tamanho de tela. Ao passar o mouse aparece a dica "Entrar na minha conta". | A tela de login atual, sem mudanças |
| 2 | Uma ação principal ("Quero conhecer") e uma secundária ("Já sou cliente") | Uma decisão clara por vez | — |
| 3 | Ilustração do nosso painel, não foto genérica | Mostra o produto real | Cards, gráfico e reservas do dashboard, com dados fictícios identificados como tal |
| 4 | "Para quem" com 4 perfis | Cada visitante se reconhece | Os papéis ADMIN, SINDICO, STAFF e RESIDENT. Cada frase vem de uma permissão que existe hoje (`backend/src/shared/constants/roles.ts`) |
| 5 | Funcionalidades em 4 grupos | Evita lista longa | Os mesmos grupos do menu lateral |
| 6 | Confiança sem números inventados | Não temos números nem depoimentos reais para mostrar | Papéis, auditoria, LGPD e bloqueio após tentativas erradas, que já existem. Fica um espaço reservado para depoimentos |
| 7 | "Instale no celular sem passar pela loja" em 3 passos | Transforma um recurso técnico em argumento | O sistema já é um PWA instalável |
| 8 | 5 dúvidas frequentes | Respondem o que trava a decisão | Respostas fiéis ao funcionamento atual (o morador recebe acesso pela administração, há seletor de condomínio etc.) |
| 9 | Contato com 4 campos e consentimento LGPD | Formulário curto converte mais | **Não existe endpoint público** para receber esse contato; veja o item 7 de "Como implementar" |
| 10 | O login ganha "Voltar ao início" e a marca vira link | Quem entrou por engano consegue voltar | Mudança pequena no `AuthShell`; o resto do login fica igual |

## O que ficou de fora, de propósito

- **Números e depoimentos.** Não temos dados reais. Colocar exemplos seria publicar informação falsa.
- **Preços e planos.** É decisão comercial. O sistema tem plano por administradora, mas nenhuma tabela pública.
- **Chat de WhatsApp flutuante e assistente de IA.** Não existem no sistema.
- **Mega-menu e páginas de produto separadas.** Uma página basta neste momento.

## Como implementar, se aprovado

Na versão 1 a mudança fica só no frontend: uma página nova, quatro arquivos alterados e testes. Nenhuma URL existente muda.

1. **Rota `/`.** Hoje ela é o dashboard protegido, e o `ProtectedRoute` de sessão manda quem não tem sessão para `/login`. A proposta é que ele mostre a tela de abertura quando o caminho for exatamente `/` e não houver sessão. Todas as outras rotas continuam indo para `/login` guardando a página de origem, e quem tem sessão continua vendo o painel em `/`.
2. **Página nova** em `frontend/src/features/landing/`, carregada sob demanda (`lazy`, como as demais páginas). Quem já está logado não baixa esse código.
3. **Componentes do próprio sistema**: `Button`, tokens do Tailwind e ícones `lucide-react`, sem CSS paralelo. O protótipo é só a referência visual.
4. **Login** (`features/auth/components/auth-shell.tsx`): acrescentar "Voltar ao início" e transformar a marca em link para `/`. Esqueci minha senha e Redefinir senha usam a mesma moldura e ganham o mesmo link.
5. **App instalado (PWA)** (`vite.config.ts`): `start_url: '/login'` e `id: '/'`. O app instalado abre direto no login, que já manda para o painel quem tem sessão. O `id` fixo mantém a identidade dos apps já instalados nos celulares; sem ele, a troca do `start_url` faria o navegador tratar o app como outro.
6. **`index.html`**: título, descrição e tags Open Graph, para o link ficar bonito quando compartilhado.
7. **Contato "Quero conhecer"**:
   - **v1 (recomendada):** sem backend. O botão abre o e-mail ou o WhatsApp com a mensagem preenchida. Preciso que você informe o endereço ou o número.
   - **v2:** endpoint público `POST /api/v1/public/leads`, com limite de requisições, validação, registro do consentimento LGPD e notificação para a administração. É mais trabalho, e um endpoint público precisa de proteção contra spam.
8. **Testes:**
   - Sem sessão, `/` mostra a tela de abertura.
   - O ícone de usuário tem o nome acessível "Entrar na minha conta" e leva a `/login`.
   - Com sessão, `/` continua no painel.
   - As outras rotas protegidas continuam indo ao login.
   - A matriz de rotas de `frontend/src/test/routes.test.tsx` é ajustada.

## Achado no caminho: login silencioso com e-mail em duas administradoras

Quando o mesmo e-mail e a mesma senha existem em duas administradoras, o servidor responde que é preciso escolher a administradora (409, `TENANT_REQUIRED`, no campo `tenantSlug`). A tela de login só sabe exibir erros dos campos e-mail e senha ([login-page.tsx:55](../../frontend/src/features/auth/login-page.tsx#L55)). Ela descarta esse erro e **não mostra nada**: a pessoa clica em Entrar e nada acontece.

Isso não faz parte desta proposta e acontece hoje, com ou sem a tela de abertura. Sugiro uma correção separada e pequena: no mínimo, exibir a mensagem. A solução completa é pedir a administradora no login.

## Decisões para você

- [x] **Aprovar a tela de abertura** (aprovada em 04/12/2026)
- [x] Ícone de usuário só com o ícone, sem o rótulo "Entrar" (decidido em 04/12/2026)
- [x] As 7 seções mantidas
- [x] "Quero conhecer": e-mail e WhatsApp configurados; o e-mail passou a ser enviado pelo servidor (veja abaixo)
- [x] Nome exibido: "Condomínio SaaS", o mesmo do login
- [x] App instalado abrindo direto no login
- [ ] Corrigir à parte o login silencioso descrito acima?

## Como ficou na implementação

- **Rota `/`:** sem sessão mostra a tela de abertura; com sessão, o painel. Os outros caminhos protegidos continuam indo ao login guardando a origem. A mudança é a opção `anonymousHome` do `ProtectedRoute` de sessão (`frontend/src/routes/protected-route.tsx`).
- **Página:** `frontend/src/features/landing/`, carregada sob demanda (chunk próprio de cerca de 26 KB). Os textos ficam em `landing-content.ts`.
- **Ícone de usuário:** só o ícone, com a dica "Entrar na minha conta" ao passar o mouse ou focar com o teclado. Esse também é o nome lido pelos leitores de tela.
- **Login, Esqueci minha senha e Redefinir senha:** ganharam "Voltar ao início", e o logotipo virou link para `/`.
- **O espaço reservado para depoimentos não foi para produção.** Ele era uma nota do protótipo; a seção Segurança mostra só os quatro itens.
- **PWA:** `start_url: '/login'` e `id: '/'`.
- **`index.html`:** descrição e Open Graph. Ficou sem `og:image`, porque ela exige o endereço completo do site.
- **"Quero conhecer":** o visitante preenche o formulário e escolhe o canal.
  - **WhatsApp:** abre a conversa dele com a mensagem pronta.
  - **E-mail:** o próprio servidor envia, pelo SMTP da API (`POST /api/v1/public/contact`), e a resposta vai direto para o e-mail do visitante. Na primeira versão o botão abria o programa de e-mail do visitante, e no computador aparecia a janela do Windows perguntando qual aplicativo usar; por isso mudou.
  - A rota é pública, com limite de 5 envios por hora por IP e um campo isca contra robôs. Sem destino ou sem SMTP, ela responde que o envio está indisponível, em vez de confirmar um envio que não aconteceu.

  As variáveis:
  - `VITE_CONTACT_WHATSAPP`: só dígitos, com DDD (ex.: `48999990000`). Sem o DDI, vale o 55 do Brasil; número de outro país começa com `+`.
  - `VITE_CONTACT_EMAIL`: liga o botão de e-mail no front e é também o destino no servidor, salvo se o backend tiver `CONTACT_EMAIL` próprio.

  **Sem nenhuma das duas, a página esconde o botão "Quero conhecer" e o formulário**, e "Já sou cliente" vira a ação principal. Com as duas, o WhatsApp é a ação principal e o e-mail a alternativa.
