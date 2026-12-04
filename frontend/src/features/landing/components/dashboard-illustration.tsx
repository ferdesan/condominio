import {
  CalendarDays,
  DoorOpen,
  Gauge,
  Megaphone,
  Vote,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const SIDE_ICONS: readonly LucideIcon[] = [Gauge, Wallet, CalendarDays, DoorOpen, Megaphone, Vote];

const STATS = [
  { label: 'Cobranças em aberto', value: 'R$ 12.480', delta: '−8%' },
  { label: 'Reservas hoje', value: '3' },
  { label: 'Ocorrências abertas', value: '5' },
  { label: 'Encomendas na portaria', value: '8' },
] as const;

const BARS = [55, 68, 62, 80, 74, 92] as const;

const RESERVATIONS = [
  { label: 'Salão · sáb 14h', color: 'bg-chart-1' },
  { label: 'Churrasqueira · dom 11h', color: 'bg-chart-2' },
  { label: 'Quadra · seg 19h', color: 'bg-chart-3' },
] as const;

/**
 * Uma ilustracao do painel, desenhada com os mesmos tokens do sistema.
 *
 * Nao e captura de tela de proposito: uma imagem envelhece a cada mudanca do
 * painel e precisaria de dados de um condominio real. Os numeros sao ficticios,
 * e a legenda diz isso. Para leitor de tela o bloco inteiro e uma imagem com
 * descricao, e nao uma tabela de numeros que nao existem.
 */
export function DashboardIllustration() {
  return (
    <figure>
      <div
        role="img"
        aria-label="Ilustração do painel do sistema com cobranças, reservas, ocorrências e encomendas"
        className="overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-elevated"
      >
        <div className="flex items-center gap-1.5 border-b border-border bg-muted/60 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-muted-foreground/30" />
          <span className="size-2.5 rounded-full bg-muted-foreground/30" />
          <span className="size-2.5 rounded-full bg-muted-foreground/30" />
          <small className="ml-3 truncate text-xs text-muted-foreground">
            Painel · Residencial Exemplo
          </small>
        </div>

        <div className="flex">
          <div className="hidden flex-col items-center gap-3 border-r border-border px-3 py-4 sm:flex">
            {SIDE_ICONS.map((Icon, index) => (
              <span
                key={index}
                className={cn(
                  'flex size-8 items-center justify-center rounded-md text-muted-foreground',
                  index === 0 && 'bg-primary/10 text-primary',
                )}
              >
                <Icon className="size-4" />
              </span>
            ))}
          </div>

          <div className="min-w-0 flex-1 space-y-3 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Visão geral</span>
              <span className="rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground">
                Dezembro
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {STATS.map((stat) => (
                <div key={stat.label} className="rounded-md border border-border p-2.5">
                  <small className="block truncate text-[0.7rem] text-muted-foreground">
                    {stat.label}
                  </small>
                  <strong className="text-base font-semibold">{stat.value}</strong>
                  {'delta' in stat ? (
                    <span className="ml-1.5 text-xs font-medium text-primary">{stat.delta}</span>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-md border border-border p-2.5">
                <small className="block text-[0.7rem] text-muted-foreground">
                  Arrecadação · 6 meses
                </small>
                <div className="mt-2 flex h-16 items-end gap-1.5">
                  {BARS.map((height, index) => (
                    <span
                      key={index}
                      className="flex-1 rounded-t-sm bg-primary/80"
                      style={{ height: `${height}%` }}
                    />
                  ))}
                </div>
              </div>
              <div className="space-y-1.5 rounded-md border border-border p-2.5">
                <small className="block text-[0.7rem] text-muted-foreground">
                  Próximas reservas
                </small>
                {RESERVATIONS.map((item) => (
                  <div key={item.label} className="flex items-center gap-2 text-xs">
                    <span className={cn('size-2 shrink-0 rounded-full', item.color)} />
                    <span className="truncate">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-2 text-center text-xs text-muted-foreground">
        Ilustração com dados fictícios.
      </figcaption>
    </figure>
  );
}
