import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  CircleUserRound,
  Menu,
  Moon,
  Sun,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';
import { contactDestinations, hasContactChannel } from './contact';
import { ContactSection } from './components/contact-section';
import { DashboardIllustration } from './components/dashboard-illustration';
import {
  AUDIENCES,
  FAQ,
  FEATURE_GROUPS,
  HERO_POINTS,
  INSTALL_STEPS,
  SECTION_LINKS,
  TRUST_ITEMS,
} from './landing-content';

/** O nome acessivel e a tarja do icone de usuario. */
export const SIGN_IN_LABEL = 'Entrar na minha conta';

function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-card',
        className,
      )}
    >
      <Building2 className="size-5" aria-hidden="true" />
    </span>
  );
}

function SectionHeading({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-10 max-w-2xl">
      <span className="text-sm font-semibold text-primary">{eyebrow}</span>
      <h2 id={id} className="mt-2 text-3xl font-bold tracking-tight text-balance">
        {title}
      </h2>
      {children ? <p className="mt-3 text-muted-foreground">{children}</p> : null}
    </div>
  );
}

function IconBadge({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
      <Icon className="size-5" aria-hidden="true" />
    </span>
  );
}

function LandingHeader() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="container flex h-16 items-center gap-8">
        <a href="#inicio" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <BrandMark />
          <span>Condomínio SaaS</span>
        </a>

        <nav aria-label="Seções da página" className="hidden items-center gap-1 lg:flex">
          {SECTION_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}
          >
            {resolvedTheme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          </Button>

          {/*
            A porta de quem ja e cliente: so o icone, em qualquer tamanho de
            tela. O nome acessivel e a tarja dizem o que ele faz, ja que o
            desenho sozinho nao diz a todo mundo.
          */}
          <Tooltip label={SIGN_IN_LABEL} side="bottom">
            <Button asChild variant="outline" size="icon" className="bg-card [&_svg]:size-5">
              <Link to="/login" aria-label={SIGN_IN_LABEL}>
                <CircleUserRound aria-hidden="true" />
              </Link>
            </Button>
          </Tooltip>

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="menu-secoes"
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          id="menu-secoes"
          aria-label="Seções da página"
          className="container flex flex-col border-t border-border py-2 lg:hidden"
        >
          {SECTION_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="rounded-md px-3 py-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>
      ) : null}
    </header>
  );
}

function HeroSection({ hasContact }: { hasContact: boolean }) {
  return (
    <section
      id="inicio"
      aria-labelledby="inicio-titulo"
      className="scroll-mt-20 bg-gradient-to-b from-primary/5 to-transparent"
    >
      <div className="container grid gap-12 py-16 lg:grid-cols-2 lg:items-center lg:py-24">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
            <Building2 className="size-4" aria-hidden="true" />
            Gestão de condomínios
          </span>
          <h1
            id="inicio-titulo"
            className="mt-5 text-4xl font-bold tracking-tight text-balance sm:text-5xl"
          >
            O condomínio inteiro, <span className="text-primary">organizado em um só lugar.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Financeiro, portaria, reservas, assembleias e comunicados para a administradora, o
            síndico, a equipe e os moradores. No computador ou no celular.
          </p>

          {/* Uma acao principal e uma secundaria: uma decisao clara por vez. */}
          <div className="mt-8 flex flex-wrap gap-3">
            {hasContact ? (
              <Button asChild size="lg">
                <a href="#contato">
                  Quero conhecer
                  <ArrowRight aria-hidden="true" />
                </a>
              </Button>
            ) : null}
            <Button asChild size="lg" variant={hasContact ? 'outline' : 'default'}>
              <Link to="/login">
                <CircleUserRound aria-hidden="true" />
                Já sou cliente
              </Link>
            </Button>
          </div>

          <ul className="mt-8 space-y-2 text-sm text-muted-foreground">
            {HERO_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2">
                <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <DashboardIllustration />
      </div>
    </section>
  );
}

function AudienceSection() {
  return (
    <section
      id="para-quem"
      aria-labelledby="para-quem-titulo"
      className="scroll-mt-20 border-y border-border bg-muted/40 py-16 sm:py-20"
    >
      <div className="container">
        <SectionHeading
          id="para-quem-titulo"
          eyebrow="Para quem"
          title="Cada pessoa vê o que precisa."
        >
          Quatro perfis com permissões próprias. Ninguém vê o que não deve, e todos usam o mesmo
          sistema.
        </SectionHeading>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map((audience) => (
            <article key={audience.role} className="app-surface p-6">
              <IconBadge icon={audience.icon} />
              <p className="mt-4 text-sm font-semibold text-primary">{audience.role}</p>
              <h3 className="mt-1 font-semibold">{audience.title}</h3>
              <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                {audience.points.map((point) => (
                  <li key={point} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  return (
    <section
      id="funcionalidades"
      aria-labelledby="funcionalidades-titulo"
      className="scroll-mt-20 py-16 sm:py-20"
    >
      <div className="container">
        <SectionHeading
          id="funcionalidades-titulo"
          eyebrow="Funcionalidades"
          title="Tudo o que o condomínio usa no dia a dia."
        >
          Organizado do mesmo jeito que você vai encontrar dentro do sistema.
        </SectionHeading>
        <div className="grid gap-4 lg:grid-cols-2">
          {FEATURE_GROUPS.map((group) => (
            <article key={group.title} className="app-surface flex gap-4 p-6">
              <IconBadge icon={group.icon} />
              <div className="min-w-0">
                <h3 className="font-semibold">{group.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{group.description}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <li
                      key={item}
                      className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
          <Building2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
          Base de cadastro: condomínios, blocos e torres, unidades, moradores e dependentes.
        </p>
      </div>
    </section>
  );
}

function TrustSection() {
  return (
    <section
      id="seguranca"
      aria-labelledby="seguranca-titulo"
      className="scroll-mt-20 border-y border-border bg-muted/40 py-16 sm:py-20"
    >
      <div className="container">
        <SectionHeading
          id="seguranca-titulo"
          eyebrow="Segurança e LGPD"
          title="Dados do condomínio tratados com cuidado."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_ITEMS.map((item) => (
            <article key={item.title} className="app-surface p-6">
              <IconBadge icon={item.icon} />
              <h3 className="mt-4 font-semibold">{item.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const PHONE_APPS = [
  'Fotos',
  'Mapas',
  'Banco',
  'Agenda',
  null,
  'Música',
  'Notas',
  'Câmera',
] as const;

function PhoneIllustration() {
  return (
    <div
      role="img"
      aria-label="Celular com o ícone do Condomínio SaaS na tela inicial"
      className="mx-auto aspect-[9/16] w-60 rounded-[2.25rem] border-[6px] border-foreground/80 bg-gradient-to-b from-primary/15 to-primary/5 p-4 shadow-elevated"
    >
      <div className="mx-auto mb-8 h-1.5 w-16 rounded-full bg-foreground/20" />
      <div className="grid grid-cols-4 gap-x-2 gap-y-5">
        {PHONE_APPS.map((app, index) =>
          app ? (
            <span key={index} className="flex flex-col items-center gap-1">
              <span className="size-10 rounded-xl bg-foreground/10" />
              <span className="text-[0.6rem] text-muted-foreground">{app}</span>
            </span>
          ) : (
            <span key={index} className="flex flex-col items-center gap-1">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-card ring-2 ring-primary/30 ring-offset-2 ring-offset-background">
                <Building2 className="size-5" />
              </span>
              <span className="text-[0.6rem] font-semibold">Condomínio</span>
            </span>
          ),
        )}
      </div>
    </div>
  );
}

function AppSection() {
  return (
    <section id="app" aria-labelledby="app-titulo" className="scroll-mt-20 py-16 sm:py-20">
      <div className="container grid gap-12 lg:grid-cols-2 lg:items-center">
        <div>
          <SectionHeading
            id="app-titulo"
            eyebrow="Aplicativo"
            title="Instale no celular sem passar pela loja."
          >
            O sistema funciona como aplicativo: ícone na tela inicial, tela cheia e tema claro ou
            escuro.
          </SectionHeading>
          <ol className="space-y-5">
            {INSTALL_STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <div>
                  <p className="font-medium">{step.title}</p>
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <PhoneIllustration />
      </div>
    </section>
  );
}

function FaqSection() {
  return (
    <section
      id="duvidas"
      aria-labelledby="duvidas-titulo"
      className="scroll-mt-20 border-y border-border bg-muted/40 py-16 sm:py-20"
    >
      <div className="container max-w-3xl">
        <SectionHeading id="duvidas-titulo" eyebrow="Dúvidas" title="Perguntas frequentes" />
        <div className="space-y-3">
          {FAQ.map((item) => (
            <details key={item.question} className="group app-surface">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg px-5 py-4 font-medium [&::-webkit-details-marker]:hidden">
                {item.question}
                <ChevronDown
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="px-5 pb-4 text-sm text-muted-foreground">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function LandingFooter() {
  const linkClass =
    'text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline';

  return (
    <footer className="border-t border-border py-10">
      <div className="container flex flex-col gap-6 text-sm md:flex-row md:items-center md:justify-between">
        <a href="#inicio" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <BrandMark className="size-8" />
          <span>Condomínio SaaS</span>
        </a>
        <nav aria-label="Links do rodapé" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link to="/login" className={linkClass}>
            Entrar
          </Link>
          <Link to="/esqueci-senha" className={linkClass}>
            Esqueci minha senha
          </Link>
          <a href="#seguranca" className={linkClass}>
            Privacidade e LGPD
          </a>
          <a href="#duvidas" className={linkClass}>
            Dúvidas
          </a>
        </nav>
        <span className="text-muted-foreground">© {new Date().getFullYear()} Condomínio SaaS</span>
      </div>
    </footer>
  );
}

/**
 * A tela de abertura: o que quem ainda nao tem sessao ve em `/`.
 *
 * Quem tem sessao nunca a ve: em `/` o roteador mostra o painel, e o codigo
 * desta pagina so e baixado quando ela e mostrada (`React.lazy` no roteador).
 * O icone de usuario no topo leva ao login, e o login tem o caminho de volta.
 */
export function LandingPage() {
  const destinations = contactDestinations();
  const hasContact = hasContactChannel(destinations);

  return (
    <div className="min-h-svh bg-background text-foreground">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:shadow-elevated"
      >
        Pular para o conteúdo
      </a>

      <LandingHeader />

      <main id="conteudo">
        <HeroSection hasContact={hasContact} />
        <AudienceSection />
        <FeaturesSection />
        <TrustSection />
        <AppSection />
        <FaqSection />
        {hasContact ? <ContactSection destinations={destinations} /> : null}
      </main>

      <LandingFooter />
    </div>
  );
}
