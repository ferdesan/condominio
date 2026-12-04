import { beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { ApiError, apiDelete, apiGetPaginated, apiPost } from '@/lib/api';
import {
  clickTrigger,
  createUser,
  renderWithProviders,
  screen,
  selectOption,
  waitFor,
  within,
} from '@/test/render';
import { makeCondominium } from '@/test/fixtures';
import type { User } from '@/types/user';
import { UsersPage } from './users-page';
import {
  allReadRequests,
  lastListParams,
  makeRole,
  makeUser,
  serveUsers,
  type UserWorld,
} from './test-utils';

const TWO_CONDOMINIUMS = [
  makeCondominium({ id: 'cond-1', name: 'Residencial Aurora' }),
  makeCondominium({ id: 'cond-2', name: 'Residencial Boreal' }),
];

// O duble fica so na camada de transporte (ADR-010); `ApiError` continua real.
vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api')>('@/lib/api');
  return {
    ...actual,
    apiGet: vi.fn(),
    apiGetPaginated: vi.fn(),
    apiPost: vi.fn(),
    apiPatch: vi.fn(),
    apiDelete: vi.fn(),
  };
});

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn(), message: vi.fn() },
}));

/** Mesmo custo de portal do Radix medido nas demais telas. */
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const mockGetPaginated = vi.mocked(apiGetPaginated);
const mockPost = vi.mocked(apiPost);
const mockDelete = vi.mocked(apiDelete);
const mockToastError = vi.mocked(toast.error);

let world: UserWorld;

const NAME = 'Marina Alves';

/** Contas com nomes previsiveis, para conferir qual pagina chegou. */
function makeRoster(count: number, offset = 0): User[] {
  return Array.from({ length: count }, (_, index) => {
    const position = offset + index + 1;
    return makeUser({
      id: `user-${position}`,
      name: `Conta ${String(position).padStart(2, '0')}`,
      email: `conta${position}@exemplo.com`,
    });
  });
}

/** Linhas de dados, sem o cabecalho. */
function dataRows(): HTMLElement[] {
  return screen.getAllByRole('row').slice(1);
}

/** Indice da coluna pelo rotulo do cabecalho, para nao depender da ordem. */
function columnIndex(label: string): number {
  const headers = within(screen.getAllByRole('row')[0]).getAllByRole('columnheader');
  return headers.findIndex((header) => header.textContent?.trim().startsWith(label));
}

/** Conteudo de uma coluna em todas as linhas, na ordem em que aparecem. */
function cellsOf(label: string): string[] {
  const index = columnIndex(label);
  return dataRows().map((row) => within(row).getAllByRole('cell')[index].textContent?.trim() ?? '');
}

/**
 * Espera as linhas chegarem.
 *
 * A tabela existe desde o primeiro quadro, com uma linha de "Carregando..." no
 * lugar dos dados; quem prova que a resposta chegou e o nome da conta.
 */
async function findRows(name: string = NAME): Promise<HTMLElement> {
  return screen.findByText(name);
}

/** Permissoes de quem pode tudo em usuarios **menos** `manage`. */
const UPDATE_WITHOUT_MANAGE = ['user:read', 'user:create', 'user:update', 'user:delete'];

/**
 * O caso do QA: `manage` concedido, `delete` nao. `manage` e curinga do recurso
 * no servidor, entao este papel exclui usuarios — apesar de a matriz mostrar a
 * coluna "Excluir" desmarcada.
 */
const MANAGE_WITHOUT_DELETE = ['user:read', 'user:create', 'user:update', 'user:manage'];

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe('Listagem de usuários', () => {
  it('percorre busca e os três filtros preservando os parametros', async () => {
    world = serveUsers({ users: [makeUser()] });
    const user = createUser();
    renderWithProviders(<UsersPage />);

    await findRows();

    await user.type(screen.getByLabelText('Buscar'), 'marina');
    await waitFor(() => expect(lastListParams().search).toBe('marina'));

    // `selectOption` usa `fireEvent`, que o RTL ja embrulha em `act`: o novo
    // pedido sai antes de a chamada retornar, entao a assercao e direta.
    selectOption(screen.getByLabelText('Status'), 'Ativo');
    expect(lastListParams().status).toBe('ACTIVE');

    selectOption(screen.getByLabelText('Papel'), 'SINDICO');
    expect(lastListParams().roleId).toBe('role-1');

    selectOption(screen.getByLabelText('Unidade'), /101/);
    expect(lastListParams().unitId).toBe('unit-1');

    // Os controles se somam em vez de se substituirem — e o condominio do shell
    // nao entra de carona: so sai quando escolhido no filtro proprio.
    expect(lastListParams()).toMatchObject({
      search: 'marina',
      status: 'ACTIVE',
      roleId: 'role-1',
      unitId: 'unit-1',
    });
    expect(lastListParams()).not.toHaveProperty('condominiumId');
  });

  it('ordenar por uma coluna envia sortOrder em maiusculas', async () => {
    world = serveUsers({ users: [makeUser()] });
    renderWithProviders(<UsersPage />);

    await findRows();

    clickTrigger(screen.getByRole('button', { name: 'Nome' }));
    await waitFor(() => expect(lastListParams().sortBy).toBe('name'));
    expect(lastListParams().sortOrder).toBe('ASC');

    // A tabela alterna a direcao; a traducao para a caixa da API e da camada de
    // dados, e e ela que precisa continuar valendo (ADR-009).
    clickTrigger(screen.getByRole('button', { name: 'Nome' }));
    await waitFor(() => expect(lastListParams().sortOrder).toBe('DESC'));
    expect(lastListParams().sortBy).toBe('name');
  });

  it('trezentas contas paginam no tamanho pedido', async () => {
    world = serveUsers({ users: makeRoster(20), total: 300 });
    const user = createUser();
    renderWithProviders(<UsersPage />);

    await screen.findByText('Conta 01');
    expect(dataRows()).toHaveLength(20);
    expect(lastListParams().perPage).toBe(20);

    world.users = makeRoster(20, 20);
    await user.click(screen.getByRole('button', { name: /próxima|próxima|next/i }));

    await waitFor(() => expect(lastListParams().page).toBe(2));
    expect(await screen.findByText('Conta 21')).toBeInTheDocument();
    expect(lastListParams().perPage).toBe(20);
  });

  it('papel e condomínios vinculados aparecem na listagem', async () => {
    world = serveUsers({
      users: [
        makeUser({
          role: makeRole({ name: 'SINDICO' }),
          condominiums: [
            { id: 'cond-1', name: 'Residencial Aurora' },
            { id: 'cond-2', name: 'Residencial Boreal' },
          ],
        }),
      ],
    });
    renderWithProviders(<UsersPage />);

    await findRows();

    // Os dois vem aninhados na resposta (`UserRepository.relations`), e nao por
    // consulta separada — entao a listagem pode exibi-los sem pedir mais nada.
    expect(cellsOf('Papel')).toEqual(['SINDICO']);
    expect(cellsOf('Condomínios')).toEqual(['Residencial Aurora, Residencial Boreal']);
  });

  it('campos ausentes viram placeholder, nunca a string "null"', async () => {
    world = serveUsers({
      users: [makeUser({ phone: null, unitId: null, condominiums: [], role: null })],
    });
    renderWithProviders(<UsersPage />);

    await findRows();

    expect(cellsOf('Telefone')).toEqual(['—']);
    expect(cellsOf('Unidade')).toEqual(['Sem unidade']);
    expect(cellsOf('Papel')).toEqual(['Papel não definido']);
    // Lista vazia significa acesso a todos do tenant, e nao a nenhum: um traco
    // aqui diria o oposto do que o registro significa.
    expect(cellsOf('Condomínios')).toEqual(['Todos os condomínios']);
    expect(screen.queryByText('null')).not.toBeInTheDocument();
  });

  it('a unidade vinculada e nomeada a partir da coleção carregada', async () => {
    world = serveUsers({ users: [makeUser({ unitId: 'unit-1' })] });
    renderWithProviders(<UsersPage />);

    await findRows();

    // A resposta de `/users` traz so o id: `UserRepository` carrega `role` e
    // `condominiums`, mas nao a unidade.
    await waitFor(() => expect(cellsOf('Unidade')).toEqual(['101 · Torre A']));
  });

  it('nenhum controle e oferecido para filtro fora da whitelist do servidor', async () => {
    world = serveUsers({ users: [makeUser()] });
    renderWithProviders(<UsersPage />);

    await findRows();

    // Whitelist do servidor: status, roleId, unitId e condominiumId. E so.
    for (const present of ['Status', 'Papel', 'Unidade', 'Condomínio']) {
      expect(screen.getByLabelText(present)).toBeInTheDocument();
    }
    for (const absent of ['Condomínios', 'E-mail']) {
      expect(screen.queryByLabelText(absent)).not.toBeInTheDocument();
    }

    // `condominiums` e uma relacao, e nao um campo: o servidor descartaria a
    // chave e voltaria a ordem padrao.
    const header = within(screen.getAllByRole('row')[0])
      .getAllByRole('columnheader')
      .find((item) => item.textContent?.trim().startsWith('Condomínios'));
    expect(within(header as HTMLElement).queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('Escopo de tenant da tela de usuários', () => {
  it('sem condomínio selecionado a tela funciona normalmente', async () => {
    world = serveUsers({ users: [makeUser()] });
    renderWithProviders(<UsersPage />, { condominium: null, condominiums: [] });

    // A lista sai sem depender de nenhuma escolha no shell: este recurso e por
    // tenant, e exigir um condominio bloquearia a tela por uma regra inexistente.
    expect(await findRows()).toBeInTheDocument();
    expect(dataRows()).toHaveLength(1);

    // E o estado de "selecione um condominio" das demais telas nao aparece aqui.
    expect(screen.queryByText('Selecione um condomínio')).not.toBeInTheDocument();
    // Sem condominios na sessao, o filtro so teria "Todos": some.
    expect(screen.queryByLabelText('Condomínio')).not.toBeInTheDocument();
  });

  it('o filtro de condomínio começa em Todos e ignora o seletor do topo', async () => {
    world = serveUsers({ users: [makeUser()] });
    renderWithProviders(<UsersPage />, {
      condominium: TWO_CONDOMINIUMS[1],
      condominiums: TWO_CONDOMINIUMS,
    });

    await findRows();

    // O topo esta no Boreal, mas a lista e da administradora inteira.
    const filter = screen.getByLabelText('Condomínio');
    expect(filter).toHaveTextContent('Todos');
    expect(lastListParams()).not.toHaveProperty('condominiumId');
    expect(screen.queryByText(/Inclui quem tem acesso/)).not.toBeInTheDocument();

    selectOption(filter, 'Residencial Aurora');
    expect(lastListParams().condominiumId).toBe('cond-1');
    // As contas sem vinculo continuam na lista, e a tela diz por que.
    expect(screen.getByText('Inclui quem tem acesso a todos os condomínios.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remover filtro Condomínio' })).toBeInTheDocument();

    selectOption(screen.getByLabelText('Condomínio'), 'Todos');
    expect(screen.getByLabelText('Condomínio')).toHaveTextContent('Todos');
    expect(screen.queryByText(/Inclui quem tem acesso/)).not.toBeInTheDocument();
    // Voltar a "Todos" reaproveita a pagina ja em cache, sem requisicao nova; o
    // proximo filtro prova que a chave saiu mesmo.
    selectOption(screen.getByLabelText('Status'), 'Ativo');
    expect(lastListParams().status).toBe('ACTIVE');
    expect(lastListParams()).not.toHaveProperty('condominiumId');
  });

  it('o condomínio do seletor do topo não entra em nenhuma requisição', async () => {
    world = serveUsers({ users: [makeUser()] });
    const user = createUser();
    renderWithProviders(<UsersPage />);

    await findRows();
    // Com filtros aplicados o risco e maior: e onde uma chave a mais entraria.
    selectOption(screen.getByLabelText('Status'), 'Ativo');
    await user.type(screen.getByLabelText('Buscar'), 'marina');
    await waitFor(() => expect(lastListParams().search).toBe('marina'));

    const requests = allReadRequests();
    expect(requests.length).toBeGreaterThan(0);
    for (const request of requests) {
      expect(request.params).not.toHaveProperty('condominiumId');
    }
    // As tres rotas que a tela alcanca, e nenhuma outra.
    expect(new Set(requests.map((request) => request.url))).toEqual(
      new Set(['/users', '/roles', '/units']),
    );
  });
});

describe('Contas globais vistas por um perfil com escopo', () => {
  /** Sindico: tem condominios, logo nao alcanca a conta da administradora. */
  const SCOPED = { role: 'SINDICO' as const, condominiumIds: ['cond-1'] };

  it('a conta global aparece na lista e vem sem acoes de linha', async () => {
    world = serveUsers({
      users: [
        makeUser({ id: 'user-local', name: 'Porteiro do Predio' }),
        makeUser({ id: 'user-global', name: 'Mariana Horizonte', condominiums: [] }),
      ],
    });
    renderWithProviders(<UsersPage />, { user: SCOPED });

    // Visivel: e a administradora da conta, uteis para suporte.
    expect(await screen.findByText('Mariana Horizonte')).toBeInTheDocument();
    expect(screen.getByText('Porteiro do Predio')).toBeInTheDocument();

    const globalRow = screen.getByText('Mariana Horizonte').closest('tr') as HTMLElement;
    const localRow = screen.getByText('Porteiro do Predio').closest('tr') as HTMLElement;

    expect(within(globalRow).getByText('Somente leitura')).toBeInTheDocument();
    expect(within(globalRow).queryByRole('button')).not.toBeInTheDocument();

    // A conta do proprio condominio continua plenamente administravel.
    expect(
      within(localRow).getByRole('button', { name: /Editar Porteiro do Predio/i }),
    ).toBeInTheDocument();
  });

  it('a conta da administradora continua editavel por quem tem alcance sobre o tenant', async () => {
    world = serveUsers({
      users: [makeUser({ id: 'user-global', name: 'Mariana Horizonte', condominiums: [] })],
    });
    renderWithProviders(<UsersPage />, { user: { role: 'ADMIN', condominiumIds: [] } });

    expect(await screen.findByText('Mariana Horizonte')).toBeInTheDocument();
    const row = screen.getByText('Mariana Horizonte').closest('tr') as HTMLElement;
    expect(within(row).queryByText('Somente leitura')).not.toBeInTheDocument();
    expect(
      within(row).getByRole('button', { name: /Editar Mariana Horizonte/i }),
    ).toBeInTheDocument();
  });

  it('o vinculo com condominio e obrigatorio para quem administra parte da administradora', async () => {
    world = serveUsers({ users: [] });
    renderWithProviders(<UsersPage />, { user: SCOPED, condominiums: TWO_CONDOMINIUMS });

    await screen.findByText('Nenhum usuário cadastrado');
    clickTrigger(await screen.findByRole('button', { name: /Novo usuário/i }));

    const dialog = () => within(screen.getByRole('dialog'));
    await userEvent.type(dialog().getByLabelText('Nome'), 'Paulo Nunes');
    await userEvent.type(dialog().getByLabelText('E-mail'), 'paulo@exemplo.com');
    selectOption(dialog().getByLabelText('Papel'), 'SINDICO');
    clickTrigger(dialog().getByRole('button', { name: 'Cadastrar' }));

    // A frase que valeria para o administrador nao vale aqui: sem vinculo a
    // conta atenderia o tenant inteiro.
    expect(await dialog().findByText(/Vínculo obrigatório/i)).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();
  });
});

describe('Estados vazios de usuários', () => {
  it('lista vazia oferece o convite', async () => {
    world = serveUsers({ users: [] });
    renderWithProviders(<UsersPage />);

    expect(await screen.findByText('Nenhum usuário cadastrado')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Convidar usuário' })).toBeInTheDocument();
    expect(screen.queryByText('Nenhum resultado para esta busca')).not.toBeInTheDocument();
  });

  it('busca sem resultado oferece limpar, e e distinta da lista vazia', async () => {
    world = serveUsers({ users: [makeUser()] });
    const user = createUser();
    renderWithProviders(<UsersPage />);

    await findRows();
    world.users = [];
    await user.type(screen.getByLabelText('Buscar'), 'Nada');

    expect(await screen.findByText('Nenhum resultado para esta busca')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Limpar busca' })).toBeInTheDocument();
    // Os dois vazios sao estados diferentes e dizem coisas diferentes.
    expect(screen.queryByText('Nenhum usuário cadastrado')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Convidar usuário' })).not.toBeInTheDocument();
  });
});

describe('Reset de senha', () => {
  it('com manage, resetar senha e oferecido e pede confirmação antes de disparar', async () => {
    world = serveUsers({ users: [makeUser()] });
    mockPost.mockResolvedValue({ temporaryPassword: 'Tmp-48219x' } as never);
    renderWithProviders(<UsersPage />, { permissions: ['user:manage'] });

    await findRows();
    clickTrigger(screen.getByRole('button', { name: `Resetar senha de ${NAME}` }));

    // Derrubar as sessoes de outra pessoa e irreversivel: o pedido so sai depois
    // da confirmacao.
    expect(await screen.findByText('Resetar a senha?')).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();

    clickTrigger(screen.getByRole('button', { name: 'Resetar senha' }));

    await waitFor(() => expect(mockPost).toHaveBeenCalledTimes(1));
    expect(mockPost.mock.calls[0][0]).toBe('/users/user-1/reset-password');
    // Corpo vazio: a tela nao oferece escolher a senha, entao o servidor gera a
    // temporaria — que e o unico caminho que nao passa senha em texto.
    expect(mockPost.mock.calls[0][1]).toEqual({});
  });

  it('a senha temporária gerada aparece uma vez, para ser entregue', async () => {
    world = serveUsers({ users: [makeUser()] });
    mockPost.mockResolvedValue({ temporaryPassword: 'Tmp-48219x' } as never);
    renderWithProviders(<UsersPage />, { permissions: ['user:manage'] });

    await findRows();
    clickTrigger(screen.getByRole('button', { name: `Resetar senha de ${NAME}` }));
    clickTrigger(await screen.findByRole('button', { name: 'Resetar senha' }));

    // Ela volta uma unica vez — o servidor guarda so o hash —, entao precisa
    // aparecer antes que a tela siga adiante.
    expect(await screen.findByText('Tmp-48219x')).toBeInTheDocument();
    expect(screen.getByText('Senha temporária gerada')).toBeInTheDocument();
  });

  it('dispensar a confirmação não dispara requisição nenhuma', async () => {
    world = serveUsers({ users: [makeUser()] });
    renderWithProviders(<UsersPage />, { permissions: ['user:manage'] });

    await findRows();
    clickTrigger(screen.getByRole('button', { name: `Resetar senha de ${NAME}` }));

    expect(await screen.findByText('Resetar a senha?')).toBeInTheDocument();
    clickTrigger(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.queryByText('Resetar a senha?')).not.toBeInTheDocument());
    expect(mockPost).not.toHaveBeenCalled();
    expect(screen.queryByText('Senha temporária gerada')).not.toBeInTheDocument();
  });

  it('com update mas sem manage, resetar senha não e oferecido', async () => {
    world = serveUsers({ users: [makeUser()] });
    renderWithProviders(<UsersPage />, { permissions: UPDATE_WITHOUT_MANAGE });

    await findRows();

    // O servidor exige `user:manage` na rota; um papel que corrige um telefone
    // ve editar e nao ve resetar (ADR-002).
    expect(screen.queryByRole('button', { name: /^Resetar senha/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: `Editar ${NAME}` })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: `Excluir ${NAME}` })).toBeInTheDocument();
  });

  /**
   * Relato de QA: papel personalizado com a coluna "Excluir" desmarcada na matriz
   * e, ainda assim, o botao Excluir aparecendo na linha do usuario vinculado.
   *
   * Nao e divergencia de permissao: e `user:manage` no papel. O servidor trata
   * `<recurso>:manage` como curinga do recurso, e `authorize('user:delete')` na
   * rota de remocao passa igual — o botao esta correto e a exclusao seria aceita.
   * O que engana e a matriz mostrar "Excluir" desmarcado num papel que exclui.
   *
   * Este teste existe para travar essa leitura: se um dia `manage` deixar de
   * implicar as outras acoes, a linha muda e aqui avisa.
   */
  it('com manage e sem delete, o botão excluir aparece mesmo assim', async () => {
    world = serveUsers({ users: [makeUser()] });
    renderWithProviders(<UsersPage />, { permissions: MANAGE_WITHOUT_DELETE });

    await findRows();

    expect(screen.getByRole('button', { name: `Excluir ${NAME}` })).toBeInTheDocument();
    // E o inverso tambem: sem `manage` e sem `delete`, nada aparece.
    screen.getByRole('button', { name: `Editar ${NAME}` });
  });

  it('sem delete e sem manage, o botão excluir nao aparece', async () => {
    world = serveUsers({ users: [makeUser()] });
    renderWithProviders(<UsersPage />, {
      permissions: ['user:read', 'user:create', 'user:update'],
    });

    await findRows();

    expect(screen.queryByRole('button', { name: /^Excluir/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: `Editar ${NAME}` })).toBeInTheDocument();
  });

  it('a recusa do servidor aparece na linha, sem toast em dobro', async () => {
    world = serveUsers({ users: [makeUser()] });
    mockPost.mockRejectedValue(new ApiError('Usuário não encontrado.', 404, 'NOT_FOUND'));
    renderWithProviders(<UsersPage />, { permissions: ['user:manage'] });

    await findRows();
    clickTrigger(screen.getByRole('button', { name: `Resetar senha de ${NAME}` }));
    clickTrigger(await screen.findByRole('button', { name: 'Resetar senha' }));

    const message = await screen.findByText('Usuário não encontrado.');
    expect(message).toHaveAttribute('role', 'alert');
    // O `onError` proprio substitui o toast global: a mesma recusa nao pode
    // aparecer duas vezes.
    expect(mockToastError).not.toHaveBeenCalled();
    expect(screen.queryByText('Senha temporária gerada')).not.toBeInTheDocument();
  });
});

describe('Exclusao e restauração de usuários', () => {
  it('excluir pede confirmação antes de remover', async () => {
    world = serveUsers({ users: [makeUser()] });
    mockDelete.mockImplementation(async () => {
      world.users = [];
    });
    renderWithProviders(<UsersPage />);

    await findRows();
    clickTrigger(screen.getByRole('button', { name: `Excluir ${NAME}` }));

    // O pedido so sai depois da confirmacao.
    expect(await screen.findByText('Excluir usuário?')).toBeInTheDocument();
    expect(mockDelete).not.toHaveBeenCalled();

    clickTrigger(screen.getByRole('button', { name: 'Excluir' }));

    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith('/users/user-1'));
    await waitFor(() => expect(screen.queryByText(NAME)).not.toBeInTheDocument());
  });

  it('um 409 de impedimento mostra a mensagem do servidor e mantem o registro', async () => {
    world = serveUsers({ users: [makeUser()] });
    mockDelete.mockRejectedValue(
      new ApiError(
        'Esta e a única conta administradora ativa. Promova outro usuário antes de alterar esta.',
        409,
        'BUSINESS_RULE_VIOLATION',
      ),
    );
    renderWithProviders(<UsersPage />);

    await findRows();
    clickTrigger(screen.getByRole('button', { name: `Excluir ${NAME}` }));
    clickTrigger(await screen.findByRole('button', { name: 'Excluir' }));

    // A exclusao nao passa `onError`, entao herda o toast global — que e a
    // apresentacao certa para um 409 que traz so a mensagem do servidor.
    await waitFor(() =>
      expect(mockToastError).toHaveBeenCalledWith(
        'Esta e a única conta administradora ativa. Promova outro usuário antes de alterar esta.',
      ),
    );
    expect(screen.getByText(NAME)).toBeInTheDocument();
  });

  it('incluir removidos envia includeDeleted, e restaurar devolve o registro', async () => {
    world = serveUsers({ users: [makeUser({ deletedAt: '2026-03-11T10:00:00.000Z' })] });
    const user = createUser();
    mockPost.mockImplementation(async () => {
      world.users = [makeUser({ deletedAt: null })];
      return world.users[0] as never;
    });
    renderWithProviders(<UsersPage />);

    await findRows();
    await user.click(screen.getByLabelText('Incluir removidos'));

    await waitFor(() => expect(lastListParams().includeDeleted).toBe(true));
    expect(screen.getByText('Removido')).toBeInTheDocument();

    clickTrigger(await screen.findByRole('button', { name: `Restaurar ${NAME}` }));

    await waitFor(() => expect(mockPost).toHaveBeenCalledWith('/users/user-1/restore'));
    await waitFor(() => expect(screen.queryByText('Removido')).not.toBeInTheDocument());
  });

  it('um operador não ve restaurar nas linhas removidas', async () => {
    world = serveUsers({ users: [makeUser({ deletedAt: '2026-03-11T10:00:00.000Z' })] });
    const user = createUser();
    renderWithProviders(<UsersPage />, { role: 'STAFF', permissions: ['user:read'] });

    await findRows();
    // Ver removidos e leitura; restaurar exige `update` (ADR-006).
    await user.click(screen.getByLabelText('Incluir removidos'));

    expect(await screen.findByText('Removido')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Restaurar/ })).not.toBeInTheDocument();
  });

  it('um operador sem escrita não recebe nenhuma ação', async () => {
    world = serveUsers({ users: [makeUser()] });
    renderWithProviders(<UsersPage />, { role: 'STAFF', permissions: ['user:read'] });

    await findRows();

    expect(screen.queryByRole('button', { name: 'Novo usuário' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Editar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Excluir/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Resetar senha/ })).not.toBeInTheDocument();
    // A leitura continua: a lista aparece inteira.
    expect(dataRows()).toHaveLength(1);
    expect(mockGetPaginated).toHaveBeenCalled();
  });
});

describe('Permissões das coleções auxiliares', () => {
  it('sem role:read o filtro de papel some e /roles não é consultado', async () => {
    world = serveUsers({ users: [makeUser()] });
    /*
     * `GET /roles` exige `role:read`. Sem o gate a consulta sai, o servidor
     * responde 403 e o toast global anuncia "Voce nao possui permissao" — o
     * sintoma relatado em `/usuarios`.
     */
    renderWithProviders(<UsersPage />, {
      role: 'SINDICO',
      permissions: ['user:read', 'user:update', 'unit:read'],
    });

    await findRows();

    expect(screen.queryByLabelText('Papel')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Unidade')).toBeInTheDocument();
    const requested = mockGetPaginated.mock.calls.map(([url]) => url);
    expect(requested).not.toContain('/roles');
    expect(requested).toContain('/units');
    expect(mockToastError).not.toHaveBeenCalled();
    // O papel continua nomeado na linha: ele vem aninhado no proprio registro.
    expect(cellsOf('Papel')).toEqual(['SINDICO']);
  });

  it('sem unit:read o filtro de unidade some e /units não é consultado', async () => {
    world = serveUsers({ users: [makeUser()] });
    renderWithProviders(<UsersPage />, {
      role: 'SINDICO',
      permissions: ['user:read', 'role:read'],
    });

    await findRows();

    expect(screen.getByLabelText('Papel')).toBeInTheDocument();
    expect(screen.queryByLabelText('Unidade')).not.toBeInTheDocument();
    expect(mockGetPaginated.mock.calls.map(([url]) => url)).not.toContain('/units');
    expect(mockToastError).not.toHaveBeenCalled();
  });
});
