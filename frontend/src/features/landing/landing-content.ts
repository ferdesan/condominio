/**
 * O texto da tela de abertura.
 *
 * **Tudo o que esta aqui o sistema faz hoje.** Cada frase de perfil vem de uma
 * permissao que o papel tem em `backend/src/shared/constants/roles.ts`, e cada
 * grupo de funcionalidades corresponde ao menu lateral (`routes/navigation.ts`).
 * Quando um modulo sair ou mudar, o texto daqui muda junto: uma pagina publica
 * que promete o que o sistema nao entrega e propaganda enganosa.
 *
 * Ficou de fora de proposito: numeros e depoimentos (nao ha dados reais para
 * mostrar), precos e planos (decisao comercial) e recursos que o sistema nao
 * tem, como chat ou assistente.
 */

import {
  Briefcase,
  CalendarDays,
  ClipboardList,
  DoorOpen,
  House,
  KeyRound,
  Megaphone,
  Package,
  ScrollText,
  ShieldCheck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

/** As ancoras do cabecalho, na ordem em que as secoes aparecem. */
export const SECTION_LINKS = [
  { href: '#para-quem', label: 'Para quem' },
  { href: '#funcionalidades', label: 'Funcionalidades' },
  { href: '#seguranca', label: 'Segurança' },
  { href: '#app', label: 'App' },
  { href: '#duvidas', label: 'Dúvidas' },
] as const;

export const HERO_POINTS = [
  'Vários condomínios numa só conta',
  'Assembleias com votação online',
  'Instala no celular, sem loja de aplicativos',
] as const;

export interface AudienceCard {
  icon: LucideIcon;
  /** O papel no sistema: ADMIN, SINDICO, STAFF e RESIDENT. */
  role: string;
  title: string;
  points: readonly string[];
}

export const AUDIENCES: readonly AudienceCard[] = [
  {
    icon: Briefcase,
    role: 'Administradora',
    title: 'Vários condomínios, uma só operação.',
    points: [
      'Toda a carteira de condomínios numa conta',
      'Usuários e papéis com permissões sob medida',
      'Auditoria de cada alteração',
    ],
  },
  {
    icon: ClipboardList,
    role: 'Síndico',
    title: 'Contas e decisões às claras.',
    points: [
      'Cobranças, despesas e balancete mensal',
      'Assembleias com votação online',
      'Aprovação de reservas e manutenções',
    ],
  },
  {
    icon: Package,
    role: 'Equipe e portaria',
    title: 'A rotina da portaria sem papel.',
    points: [
      'Registro de visitantes e veículos',
      'Encomendas e correspondências',
      'Ocorrências do dia a dia',
    ],
  },
  {
    icon: House,
    role: 'Morador',
    title: 'O condomínio na palma da mão.',
    points: [
      'Reserva de áreas comuns',
      'Voto em assembleias e avisos de encomendas',
      'Cobranças, comunicados e documentos',
    ],
  },
];

export interface FeatureGroup {
  icon: LucideIcon;
  title: string;
  description: string;
  items: readonly string[];
}

export const FEATURE_GROUPS: readonly FeatureGroup[] = [
  {
    icon: Wallet,
    title: 'Financeiro',
    description: 'Do lançamento à prestação de contas do mês.',
    items: ['Cobranças e pagamentos', 'Despesas', 'Plano de contas', 'Balancete mensal'],
  },
  {
    icon: DoorOpen,
    title: 'Portaria e operação',
    description: 'Quem entrou, o que chegou e o que precisa de reparo.',
    items: ['Visitantes', 'Encomendas', 'Veículos', 'Prestadores', 'Funcionários', 'Manutenções'],
  },
  {
    icon: Megaphone,
    title: 'Comunicação e decisões',
    description: 'Avisos que chegam e decisões que ficam registradas.',
    items: [
      'Comunicados',
      'Assembleias e votações',
      'Ocorrências',
      'Documentos',
      'Notificações em tempo real',
    ],
  },
  {
    icon: CalendarDays,
    title: 'Áreas comuns e reservas',
    description: 'Regras de uso aplicadas automaticamente, com aprovação quando a área exige.',
    items: [
      'Horários e capacidade',
      'Taxa por área',
      'Aprovação do síndico',
      'Aviso quando a reserva muda',
    ],
  },
];

export interface TrustItem {
  icon: LucideIcon;
  title: string;
  description: string;
}

export const TRUST_ITEMS: readonly TrustItem[] = [
  {
    icon: Users,
    title: 'Acesso por papel',
    description: 'Cada pessoa só vê e altera o que o próprio papel permite.',
  },
  {
    icon: ScrollText,
    title: 'Auditoria',
    description: 'Registro de quem alterou o quê e quando, sem possibilidade de edição.',
  },
  {
    icon: ShieldCheck,
    title: 'LGPD',
    description: 'Pedidos do titular, exportação de dados e registro de consentimento.',
  },
  {
    icon: KeyRound,
    title: 'Proteção da conta',
    description: 'Bloqueio após tentativas erradas e recuperação de senha por e-mail.',
  },
];

export const INSTALL_STEPS = [
  {
    title: 'Abra o endereço no navegador do celular',
    description: 'Chrome, Safari ou Edge.',
  },
  {
    title: 'Toque em "Adicionar à tela inicial"',
    description: 'O ícone do condomínio aparece junto com os outros apps.',
  },
  {
    title: 'Entre com seu e-mail e senha',
    description: 'Os mesmos do computador.',
  },
] as const;

export const FAQ = [
  {
    question: 'Já sou cliente. Como eu entro?',
    answer:
      'Toque no ícone de usuário no topo da página ou em "Já sou cliente". Se esqueceu a senha, use "Esqueci minha senha" na tela de entrada.',
  },
  {
    question: 'Como os moradores recebem acesso?',
    answer:
      'A administração cadastra o morador e cria o usuário dele. O morador entra com o próprio e-mail e vê só a sua unidade.',
  },
  {
    question: 'Dá para cuidar de mais de um condomínio?',
    answer:
      'Sim. A administradora vê todos os condomínios da carteira e troca entre eles pelo seletor no topo do sistema.',
  },
  {
    question: 'Preciso instalar algum programa?',
    answer:
      'Não. Funciona no navegador. No celular, você pode adicionar à tela inicial e usar como aplicativo.',
  },
  {
    question: 'Como os dados são protegidos?',
    answer:
      'Acesso por papel, registro de auditoria de cada alteração e atendimento aos pedidos previstos na LGPD.',
  },
] as const;
