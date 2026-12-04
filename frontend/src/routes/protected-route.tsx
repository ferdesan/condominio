import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { FullPageLoader } from '@/features/misc/full-page-loader';
import { ForbiddenPage } from '@/features/misc/forbidden-page';

export interface ProtectedRouteProps {
  permission?: string;
  /**
   * O que mostrar a quem nao tem sessao quando o caminho e exatamente `/`, no
   * lugar do redirecionamento para o login.
   *
   * So a guarda de sessao do topo do roteador recebe isto: `/` e o endereco
   * que se divulga, e quem chega nele sem conta precisa de uma porta de
   * entrada, nao de um formulario de senha. Qualquer outro caminho protegido
   * continua indo ao login guardando a origem, e quem tem sessao continua
   * vendo o painel em `/`.
   */
  anonymousHome?: ReactNode;
}

/**
 * Exige sessao valida e, quando informada, a permissao da rota. A checagem aqui
 * e de experiencia: o backend continua sendo a autoridade em cada requisicao.
 */
export function ProtectedRoute({ permission, anonymousHome }: ProtectedRouteProps) {
  const { isAuthenticated, initializing, can } = useAuth();
  const location = useLocation();

  // Sem esperar a revalidacao, um F5 jogaria o usuario logado para o login.
  if (initializing) return <FullPageLoader label="Restaurando sessão" />;

  if (!isAuthenticated) {
    if (anonymousHome !== undefined && location.pathname === '/') return <>{anonymousHome}</>;
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!can(permission)) return <ForbiddenPage />;

  return <Outlet />;
}
