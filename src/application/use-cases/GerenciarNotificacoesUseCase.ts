/** Description: Caso de uso de aplicação para orquestrar notificações locais de foco, lembrete de streak e limpeza de sessão. */

import type { INotificationGateway } from '../../domain/gateways/INotificationGateway';

export interface NotificarSessaoEmAndamentoParams {
  disciplina: string;
  topico?: string | null;
  duracaoAlvoMinutos: number;
  terminaEm: Date;
  segundosRestantes: number;
}

export interface ResultadoLembreteStreak {
  agendado: boolean;
  canAskAgain: boolean;
}

export class GerenciarNotificacoesUseCase {
  constructor(private readonly notificationGateway: INotificationGateway) {}

  /** Exibe a notificação persistente da sessão ativa e agenda o alarme de conclusão do timer. */
  async notificarSessaoEmAndamento(params: NotificarSessaoEmAndamentoParams): Promise<void> {
    await Promise.all([
      this.notificationGateway.exibirSessaoAtiva({
        disciplina: params.disciplina,
        topico: params.topico ?? null,
        duracaoAlvoMinutos: params.duracaoAlvoMinutos,
        terminaEm: params.terminaEm,
      }),
      this.notificationGateway.agendarConclusaoTimer({
        disciplina: params.disciplina,
        segundosRestantes: params.segundosRestantes,
        terminaEm: params.terminaEm,
      }),
    ]);
  }

  /** Remove a notificação contínua da sessão e cancela o agendamento de término do timer. */
  async encerrarNotificacoesSessao(): Promise<void> {
    await Promise.all([
      this.notificationGateway.encerrarSessaoAtiva(),
      this.notificationGateway.cancelarConclusaoTimer(),
    ]);
  }

  /** Agenda o lembrete diário de streak e diagnostica permissão caso o agendamento seja negado. */
  async sincronizarLembreteStreak(
    streakAtual: number,
    hora?: number,
    minuto?: number,
  ): Promise<ResultadoLembreteStreak> {
    const agendado = await this.notificationGateway.agendarLembreteDiarioStreak({
      streakAtual,
      hora,
      minuto,
    });

    if (agendado) {
      return { agendado: true, canAskAgain: true };
    }

    const diagnostico = await this.notificationGateway.diagnosticarPermissao?.();
    return {
      agendado: false,
      canAskAgain: diagnostico?.canAskAgain ?? true,
    };
  }

  /** Cancela apenas o lembrete diário de streak. */
  async cancelarLembreteStreak(): Promise<void> {
    await this.notificationGateway.cancelarLembreteDiarioStreak();
  }

  /** Cancela notificações de sessão ativa, conclusão do timer e lembrete diário de streak (ex.: logout/reset). */
  async cancelarTodasNotificacoes(): Promise<void> {
    await Promise.all([
      this.notificationGateway.encerrarSessaoAtiva(),
      this.notificationGateway.cancelarConclusaoTimer(),
      this.notificationGateway.cancelarLembreteDiarioStreak(),
    ]);
  }

  /** Inscreve um callback para cliques em notificações (app aberto, segundo plano ou cold start). */
  escutarCliqueNotificacao(callback: (tipo: string | undefined) => void): () => void {
    return this.notificationGateway.escutarCliqueNotificacao?.(callback) ?? (() => {});
  }
}
