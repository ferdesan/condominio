import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiPost } from '@/lib/api';
import { AuthProvider } from '@/providers/auth-provider';
import { ThemeProvider } from '@/providers/theme-provider';
import { makeAuthUser } from '@/test/fixtures';
import { createUser, renderWithProviders, screen, waitFor, within } from '@/test/render';
import { LoginPage } from './login-page';

// O duble fica so na camada de transporte (ADR-010); `ApiError` e o
// `AuthProvider` sao os reais, para conferir o corpo que chega ao servidor.
vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api')>('@/lib/api');
  return { ...actual, apiGet: vi.fn(), apiPost: vi.fn() };
});

vi.setConfig({ testTimeout: 60_000 });

const mockPost = vi.mocked(apiPost);

const OPTIONS = [
  { value: 'ferdesan', label: 'Ferdesan System' },
  { value: 'segunda-adm', label: 'Administradora Segunda' },
];

/** O 409 que o servidor devolve quando a senha confere em mais de uma administradora. */
function tenantRequired(options?: typeof OPTIONS) {
  return new ApiError('Informe a administradora para concluir o acesso.', 409, 'CONFLICT', [
    {
      field: 'tenantSlug',
      message: 'Selecione a administradora desejada.',
      code: 'TENANT_REQUIRED',
      options,
    },
  ]);
}

const LOGGED_IN = {
  user: makeAuthUser(),
  tokens: { accessToken: 'access-token', refreshToken: 'refresh-token' },
};

function renderLogin() {
  return renderWithProviders(
    <ThemeProvider>
      <AuthProvider>
        <LoginPage />
      </AuthProvider>
    </ThemeProvider>,
    { user: null, route: '/login' },
  );
}

async function fillAndSubmit(user: ReturnType<typeof createUser>) {
  await user.type(screen.getByLabelText('E-mail'), 'admin@horizonte.com.br');
  await user.type(screen.getByLabelText('Senha'), 'Demo@1234');
  await user.click(screen.getByRole('button', { name: 'Entrar' }));
}

function loginBodies(): Array<Record<string, unknown>> {
  return mockPost.mock.calls
    .filter(([url]) => url === '/auth/login')
    .map(([, body]) => body as Record<string, unknown>);
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe('Login com e-mail em mais de uma administradora', () => {
  it('pergunta em qual administradora entrar, em vez de não fazer nada', async () => {
    mockPost.mockRejectedValueOnce(tenantRequired(OPTIONS));
    const user = createUser();
    renderLogin();

    await fillAndSubmit(user);

    const group = await screen.findByRole('group', { name: 'Administradora' });
    expect(group).toHaveAccessibleDescription(
      'Este e-mail tem acesso a mais de uma administradora. Escolha em qual entrar.',
    );
    const radios = within(group).getAllByRole('radio');
    expect(radios.map((radio) => radio.getAttribute('value'))).toEqual(['ferdesan', 'segunda-adm']);
    expect(within(group).getByLabelText('Administradora Segunda')).toBeInTheDocument();
    // Quem usa teclado vai direto para a pergunta que acabou de aparecer.
    await waitFor(() => expect(radios[0]).toHaveFocus());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('entra na administradora escolhida', async () => {
    mockPost
      .mockRejectedValueOnce(tenantRequired(OPTIONS))
      .mockResolvedValueOnce(LOGGED_IN as never);
    const user = createUser();
    renderLogin();

    await fillAndSubmit(user);
    await user.click(await screen.findByLabelText('Administradora Segunda'));
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(loginBodies()).toHaveLength(2));
    expect(loginBodies()[0]).toEqual({ email: 'admin@horizonte.com.br', password: 'Demo@1234' });
    expect(loginBodies()[1]).toEqual({
      email: 'admin@horizonte.com.br',
      password: 'Demo@1234',
      tenantSlug: 'segunda-adm',
    });
  });

  it('sem escolher, avisa e não chama o servidor de novo', async () => {
    mockPost.mockRejectedValueOnce(tenantRequired(OPTIONS));
    const user = createUser();
    renderLogin();

    await fillAndSubmit(user);
    await screen.findByRole('group', { name: 'Administradora' });
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('Escolha a administradora.')).toBeInTheDocument();
    expect(loginBodies()).toHaveLength(1);
  });

  it('trocar o e-mail tira a pergunta: as opções eram daquele e-mail', async () => {
    mockPost.mockRejectedValueOnce(tenantRequired(OPTIONS));
    const user = createUser();
    renderLogin();

    await fillAndSubmit(user);
    await screen.findByRole('group', { name: 'Administradora' });
    await user.type(screen.getByLabelText('E-mail'), 'x');

    expect(screen.queryByRole('group', { name: 'Administradora' })).not.toBeInTheDocument();
  });

  it('servidor sem a lista de opções: mostra a mensagem, nunca o silêncio', async () => {
    mockPost.mockRejectedValueOnce(tenantRequired());
    const user = createUser();
    renderLogin();

    await fillAndSubmit(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Selecione a administradora desejada.',
    );
  });

  it('administradora suspensa: a recusa aparece com a escolha ainda na tela', async () => {
    mockPost
      .mockRejectedValueOnce(tenantRequired(OPTIONS))
      .mockRejectedValueOnce(
        new ApiError('Administradora suspensa. Entre em contato com o suporte.', 403, 'FORBIDDEN'),
      );
    const user = createUser();
    renderLogin();

    await fillAndSubmit(user);
    await user.click(await screen.findByLabelText('Ferdesan System'));
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Administradora suspensa.');
    expect(screen.getByRole('group', { name: 'Administradora' })).toBeInTheDocument();
  });
});
