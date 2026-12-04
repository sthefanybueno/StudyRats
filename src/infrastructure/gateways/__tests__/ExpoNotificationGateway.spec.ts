/** Description: Testes unitários do ExpoNotificationGateway (sessão ativa sticky, timer e lembrete diário de streak). */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import {
  ExpoNotificationGateway,
  NOTIF_ID_SESSAO_ATIVA,
  NOTIF_ID_STREAK_DIARIO,
  NOTIF_ID_TIMER_FIM,
} from '../ExpoNotificationGateway';

describe('ExpoNotificationGateway', () => {
  let gateway: ExpoNotificationGateway;

  beforeEach(() => {
    jest.clearAllMocks();
    gateway = new ExpoNotificationGateway();
  });

  it('deve exibir notificação persistente ao iniciar sessão ativa', async () => {
    const terminaEm = new Date(2026, 10, 24, 10, 30, 0);
    await gateway.exibirSessaoAtiva({
      disciplina: 'Cálculo I',
      topico: 'Derivadas',
      duracaoAlvoMinutos: 45,
      terminaEm,
    });

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: NOTIF_ID_SESSAO_ATIVA,
        content: expect.objectContaining({
          title: 'Sessão de foco em andamento',
          body: expect.stringContaining('Cálculo I · Derivadas'),
          autoDismiss: false,
        }),
      })
    );
  });

  it('deve encerrar a notificação de sessão ativa ao pausar, concluir ou cancelar', async () => {
    await gateway.encerrarSessaoAtiva();

    expect(Notifications.dismissNotificationAsync).toHaveBeenCalledWith(NOTIF_ID_SESSAO_ATIVA);
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(NOTIF_ID_SESSAO_ATIVA);
  });

  it('deve agendar notificação de conclusão do timer com segundos restantes', async () => {
    await gateway.agendarConclusaoTimer({
      disciplina: 'Algoritmos',
      segundosRestantes: 1500,
    });

    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(NOTIF_ID_TIMER_FIM);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: NOTIF_ID_TIMER_FIM,
        trigger: expect.objectContaining({
          seconds: 1500,
        }),
      })
    );
  });

  it('deve agendar e cancelar o lembrete diário de streak', async () => {
    await gateway.agendarLembreteDiarioStreak({ streakAtual: 5, hora: 20, minuto: 0 });

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: NOTIF_ID_STREAK_DIARIO,
        content: expect.objectContaining({
          body: expect.stringContaining('5 dias'),
        }),
        trigger: expect.objectContaining({
          hour: 20,
          minute: 0,
        }),
      })
    );

    await gateway.cancelarLembreteDiarioStreak();
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(NOTIF_ID_STREAK_DIARIO);
  });

  it('deve usar trigger DATE com alarmClock no Android quando terminaEm for informado', async () => {
    const osOriginal = Platform.OS;
    (Platform as any).OS = 'android';
    const terminaEm = new Date(2026, 11, 3, 21, 0, 0);

    try {
      await gateway.agendarConclusaoTimer({
        disciplina: 'Banco de Dados',
        segundosRestantes: 1800,
        terminaEm,
      });

      expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          identifier: NOTIF_ID_TIMER_FIM,
          trigger: expect.objectContaining({
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: terminaEm,
            delivery: 'alarmClock',
          }),
        })
      );
    } finally {
      (Platform as any).OS = osOriginal;
    }
  });

  it('deve deduplicar chamadas concorrentes de solicitarPermissao', async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({
      granted: false,
      status: 'undetermined',
      canAskAgain: true,
    });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({
      granted: true,
      status: 'granted',
    });

    const [p1, p2] = await Promise.all([
      gateway.solicitarPermissao(),
      gateway.solicitarPermissao(),
    ]);

    expect(p1).toBe(true);
    expect(p2).toBe(true);
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('deve diagnosticar permissão bloqueada permanentemente', async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValue({
      granted: false,
      status: 'denied',
      canAskAgain: false,
    });

    const diag = await gateway.diagnosticarPermissao();

    expect(diag).toEqual({ concedida: false, canAskAgain: false });
  });

  it('deve escutar clique em notificação no cold start e em tempo real e remover listener no cleanup', async () => {
    const removeMock = jest.fn();
    let listenerCallback: ((res: any) => void) | undefined;
    (Notifications.getLastNotificationResponseAsync as jest.Mock).mockResolvedValue({
      notification: { request: { content: { data: { tipo: 'lembrete_streak' } } } },
    });
    (Notifications.addNotificationResponseReceivedListener as jest.Mock).mockImplementation((cb) => {
      listenerCallback = cb;
      return { remove: removeMock };
    });

    const onTap = jest.fn();
    const cleanup = gateway.escutarCliqueNotificacao(onTap);

    await Promise.resolve();
    expect(onTap).toHaveBeenCalledWith('lembrete_streak');

    listenerCallback?.({
      notification: { request: { content: { data: { tipo: 'timer_fim' } } } },
    });
    expect(onTap).toHaveBeenCalledWith('timer_fim');

    cleanup();
    expect(removeMock).toHaveBeenCalledTimes(1);
  });
});
