/** Description: Testes unitários de GerenciarNotificacoesUseCase (sessão ativa, streak e limpeza de sessão). */

import type { INotificationGateway } from '../../../domain/gateways/INotificationGateway';
import { GerenciarNotificacoesUseCase } from '../GerenciarNotificacoesUseCase';

function criarGatewayMock(): jest.Mocked<Required<INotificationGateway>> {
  return {
    solicitarPermissao: jest.fn().mockResolvedValue(true),
    diagnosticarPermissao: jest.fn().mockResolvedValue({ concedida: true, canAskAgain: true }),
    exibirSessaoAtiva: jest.fn().mockResolvedValue(undefined),
    encerrarSessaoAtiva: jest.fn().mockResolvedValue(undefined),
    agendarConclusaoTimer: jest.fn().mockResolvedValue(undefined),
    cancelarConclusaoTimer: jest.fn().mockResolvedValue(undefined),
    agendarLembreteDiarioStreak: jest.fn().mockResolvedValue(true),
    cancelarLembreteDiarioStreak: jest.fn().mockResolvedValue(undefined),
    escutarCliqueNotificacao: jest.fn().mockReturnValue(jest.fn()),
  };
}

describe('GerenciarNotificacoesUseCase', () => {
  it('deve exibir notificação sticky e agendar alarme com terminaEm ao notificar sessão em andamento', async () => {
    const gateway = criarGatewayMock();
    const useCase = new GerenciarNotificacoesUseCase(gateway);
    const terminaEm = new Date(2026, 11, 3, 20, 30, 0);

    await useCase.notificarSessaoEmAndamento({
      disciplina: 'Redes de Computadores',
      topico: 'TCP/IP',
      duracaoAlvoMinutos: 40,
      terminaEm,
      segundosRestantes: 2400,
    });

    expect(gateway.exibirSessaoAtiva).toHaveBeenCalledWith({
      disciplina: 'Redes de Computadores',
      topico: 'TCP/IP',
      duracaoAlvoMinutos: 40,
      terminaEm,
    });
    expect(gateway.agendarConclusaoTimer).toHaveBeenCalledWith({
      disciplina: 'Redes de Computadores',
      segundosRestantes: 2400,
      terminaEm,
    });
  });

  it('deve encerrar notificação ativa e timer ao finalizar/pausar sessão', async () => {
    const gateway = criarGatewayMock();
    const useCase = new GerenciarNotificacoesUseCase(gateway);

    await useCase.encerrarNotificacoesSessao();

    expect(gateway.encerrarSessaoAtiva).toHaveBeenCalledTimes(1);
    expect(gateway.cancelarConclusaoTimer).toHaveBeenCalledTimes(1);
  });

  it('deve retornar agendado false e canAskAgain false quando permissão estiver bloqueada', async () => {
    const gateway = criarGatewayMock();
    gateway.agendarLembreteDiarioStreak.mockResolvedValue(false);
    gateway.diagnosticarPermissao.mockResolvedValue({ concedida: false, canAskAgain: false });
    const useCase = new GerenciarNotificacoesUseCase(gateway);

    const resultado = await useCase.sincronizarLembreteStreak(4);

    expect(resultado).toEqual({ agendado: false, canAskAgain: false });
    expect(gateway.diagnosticarPermissao).toHaveBeenCalledTimes(1);
  });

  it('deve cancelar todas as notificações ao encerrar ou resetar a sessão', async () => {
    const gateway = criarGatewayMock();
    const useCase = new GerenciarNotificacoesUseCase(gateway);

    await useCase.cancelarTodasNotificacoes();

    expect(gateway.encerrarSessaoAtiva).toHaveBeenCalledTimes(1);
    expect(gateway.cancelarConclusaoTimer).toHaveBeenCalledTimes(1);
    expect(gateway.cancelarLembreteDiarioStreak).toHaveBeenCalledTimes(1);
  });

  it('deve delegar escutarCliqueNotificacao e retornar função de cancelamento', () => {
    const gateway = criarGatewayMock();
    const remover = jest.fn();
    gateway.escutarCliqueNotificacao.mockReturnValue(remover);
    const useCase = new GerenciarNotificacoesUseCase(gateway);
    const cb = jest.fn();

    const cleanup = useCase.escutarCliqueNotificacao(cb);
    cleanup();

    expect(gateway.escutarCliqueNotificacao).toHaveBeenCalledWith(cb);
    expect(remover).toHaveBeenCalledTimes(1);
  });
});
