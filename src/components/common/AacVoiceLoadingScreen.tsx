import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Loader2, CheckCircle2, ArrowRight, Mic } from 'lucide-react';
import { preloadVoicePack, PreloadProgress } from '../../services/aacPreloadService';
import { playChime } from '../../utils/audio/chimes';
import { getVoicePersonaById } from '../../data/voicePersonasData';
import { t, subscribeToLanguage, getLanguage } from '../../services/translator';

const SYNC_LOADING_STRINGS: Record<string, Record<string, string>> = {
  es: {
    'Preparing Your Voice': 'Preparando tu voz',
    'Preparing your voice...': 'Preparando tu voz...',
    'Loading Your Voice': 'Preparando tu voz',
    'Voice Ready!': '¡Voz lista!',
    'Voice Pack Ready!': '¡Voz lista!',
    'Downloading neural voice model for offline speech.': 'Descargando modelo de voz para hablar sin conexión.',
    'Voice model ready for communication.': 'Modelo de voz listo para comunicarse.',
    'Speech Tiles Ready': 'Casillas listas',
    'Speech Tiles Cached': 'Casillas listas',
    'Voice Model': 'Modelo de voz',
    'Ready for communication!': '¡Listo para comunicarse!',
    'Connecting to neural speech engine...': 'Conectando con el motor de voz...',
    'Preparing speech cache...': 'Preparando la voz...',
    'Continue to app': 'Continuar a la aplicación',
    'Downloading voice model...': 'Descargando modelo de voz...',
    'Downloading neural voice model...': 'Descargando modelo de voz...',
    'Preparing neural speech engine...': 'Preparando motor de voz...',
    'Speech engine ready': 'Motor de voz listo',
    'Voice model ready': 'Modelo de voz listo',
    'Optimizing speech tiles...': 'Optimizando casillas...',
    'Voice': 'Voz',
  },
  fr: {
    'Preparing Your Voice': 'Préparation de votre voix',
    'Preparing your voice...': 'Préparation de votre voix...',
    'Loading Your Voice': 'Préparation de votre voix',
    'Voice Ready!': 'Voix prête !',
    'Voice Pack Ready!': 'Voix prête !',
    'Downloading neural voice model for offline speech.': 'Téléchargement du modèle vocal pour la synthèse hors ligne.',
    'Voice model ready for communication.': 'Modèle vocal prêt pour la communication.',
    'Speech Tiles Ready': 'Cases prêtes',
    'Speech Tiles Cached': 'Cases prêtes',
    'Voice Model': 'Modèle vocal',
    'Ready for communication!': 'Prêt pour la communication !',
    'Connecting to neural speech engine...': 'Connexion au moteur vocal...',
    'Preparing speech cache...': 'Préparation de la synthèse vocale...',
    'Continue to app': 'Continuer vers l\'application',
    'Downloading voice model...': 'Téléchargement du modèle vocal...',
    'Downloading neural voice model...': 'Téléchargement du modèle vocal...',
    'Preparing neural speech engine...': 'Préparation du moteur vocal...',
    'Speech engine ready': 'Moteur vocal prêt',
    'Voice model ready': 'Modèle vocal prêt',
    'Optimizing speech tiles...': 'Optimisation des cases vocales...',
    'Voice': 'Voix',
  },
  fr_ca: {
    'Preparing Your Voice': 'Préparation de votre voix québécoise',
    'Preparing your voice...': 'Préparation de votre voix québécoise...',
    'Loading Your Voice': 'Préparation de votre voix québécoise',
    'Voice Ready!': 'Voix québécoise prête !',
    'Voice Pack Ready!': 'Voix québécoise prête !',
    'Downloading neural voice model for offline speech.': 'Téléchargement du modèle vocal québécois hors ligne.',
    'Voice model ready for communication.': 'Modèle vocal prêt pour la communication.',
    'Speech Tiles Ready': 'Cases prêtes',
    'Speech Tiles Cached': 'Cases prêtes',
    'Voice Model': 'Modèle vocal',
    'Ready for communication!': 'Prêt pour la communication !',
    'Connecting to neural speech engine...': 'Connexion au moteur vocal québécois...',
    'Preparing speech cache...': 'Préparation de la voix québécoise...',
    'Continue to app': 'Aller à l\'application',
    'Downloading voice model...': 'Téléchargement du modèle québécois...',
    'Downloading neural voice model...': 'Téléchargement du modèle québécois...',
    'Preparing neural speech engine...': 'Préparation du moteur de voix québécois...',
    'Speech engine ready': 'Moteur vocal prêt',
    'Voice model ready': 'Modèle vocal prêt',
    'Optimizing speech tiles...': 'Optimisation des cases...',
    'Voice': 'Voix',
  },
  de: {
    'Preparing Your Voice': 'Bereite deine Stimme vor',
    'Preparing your voice...': 'Bereite deine Stimme vor...',
    'Loading Your Voice': 'Bereite deine Stimme vor',
    'Voice Ready!': 'Stimme bereit!',
    'Voice Pack Ready!': 'Stimme bereit!',
    'Downloading neural voice model for offline speech.': 'Lade Sprachmodell für Offline-Nutzung herunter.',
    'Voice model ready for communication.': 'Sprachmodell bereit zur Kommunikation.',
    'Speech Tiles Ready': 'Sprachfelder bereit',
    'Speech Tiles Cached': 'Sprachfelder bereit',
    'Voice Model': 'Sprachmodell',
    'Ready for communication!': 'Bereit zur Kommunikation!',
    'Connecting to neural speech engine...': 'Verbindung zum Sprachmodul...',
    'Preparing speech cache...': 'Sprachspeicher wird vorbereitet...',
    'Continue to app': 'Weiter zur App',
    'Downloading voice model...': 'Lade Sprachmodell herunter...',
    'Downloading neural voice model...': 'Lade Sprachmodell herunter...',
    'Preparing neural speech engine...': 'Bereite neuronales Sprachmodul vor...',
    'Speech engine ready': 'Sprachmodul einsatzbereit',
    'Voice model ready': 'Sprachmodell einsatzbereit',
    'Optimizing speech tiles...': 'Optimiere Sprachfelder...',
    'Voice': 'Stimme',
  },
  it: {
    'Preparing Your Voice': 'Caricamento della tua voce',
    'Preparing your voice...': 'Preparazione della tua voce...',
    'Loading Your Voice': 'Caricamento della tua voce',
    'Voice Ready!': 'Pacchetto vocale pronto!',
    'Downloading neural voice model for offline speech.': 'Download del modello vocale per la sintesi vocale offline.',
    'Voice model ready for communication.': 'Modello vocale pronto per la comunicazione.',
    'Speech Tiles Cached': 'Tessere vocali salvate',
    'Ready for communication!': 'Pronto per comunicare!',
    'Connecting to neural speech engine...': 'Connessione al motore vocale...',
    'Preparing speech cache...': 'Preparazione della voce...',
    'Continue to app': 'Continua con l\'app',
    'Downloading voice model...': 'Download del modello vocale...',
    'Downloading neural voice model...': 'Download del modello vocale neurale...',
    'Preparing neural speech engine...': 'Preparazione del motore vocale neurale...',
    'Speech engine ready': 'Motore vocale pronto',
    'Voice model ready': 'Modello vocale pronto',
    'Voice': 'Voce',
  },
  pt: {
    'Preparing Your Voice': 'Carregando sua voz',
    'Preparing your voice...': 'Preparando sua voz...',
    'Loading Your Voice': 'Carregando sua voz',
    'Voice Ready!': 'Pacote de voz pronto!',
    'Downloading neural voice model for offline speech.': 'Baixando modelo de voz para fala offline.',
    'Voice model ready for communication.': 'Modelo de voz pronto para comunicação.',
    'Speech Tiles Cached': 'Botões de voz salvos',
    'Ready for communication!': 'Pronto para comunicação!',
    'Connecting to neural speech engine...': 'Conectando ao motor de voz...',
    'Preparing speech cache...': 'Preparando a voz...',
    'Continue to app': 'Continuar para o aplicativo',
    'Downloading voice model...': 'Baixando modelo de voz...',
    'Downloading neural voice model...': 'Baixando modelo de voz neural...',
    'Preparing neural speech engine...': 'Preparando motor de voz neural...',
    'Speech engine ready': 'Motor de voz pronto',
    'Voice model ready': 'Modelo de voz pronto',
    'Voice': 'Voz',
  },
  ru: {
    'Preparing Your Voice': 'Подготовка вашего голоса',
    'Preparing your voice...': 'Подготовка вашего голоса...',
    'Loading Your Voice': 'Загрузка вашего голоса',
    'Voice Ready!': 'Голосовой пакет готов!',
    'Downloading neural voice model for offline speech.': 'Загрузка голосовой модели для работы без интернета.',
    'Voice model ready for communication.': 'Голосовая модель готова к общению.',
    'Speech Tiles Cached': 'Карточки подготовлены',
    'Ready for communication!': 'Готов к общению!',
    'Connecting to neural speech engine...': 'Подключение к голосовому движку...',
    'Preparing speech cache...': 'Подготовка голосовой памяти...',
    'Continue to app': 'Перейти в приложение',
    'Downloading voice model...': 'Загрузка модели голоса...',
    'Downloading neural voice model...': 'Загрузка нейросетевой модели...',
    'Preparing neural speech engine...': 'Инициализация голосовой нейросети...',
    'Speech engine ready': 'Голосовой движок готов',
    'Voice model ready': 'Голосовая модель готова',
    'Voice': 'Голос',
  },
  vi: {
    'Preparing Your Voice': 'Đang chuẩn bị giọng nói',
    'Preparing your voice...': 'Đang chuẩn bị giọng nói...',
    'Loading Your Voice': 'Đang tải giọng nói của bạn',
    'Voice Ready!': 'Gói giọng nói đã sẵn sàng!',
    'Downloading neural voice model for offline speech.': 'Đang tải mô hình giọng nói để sử dụng ngoại tuyến.',
    'Voice model ready for communication.': 'Mô hình giọng nói đã sẵn sàng giao tiếp.',
    'Speech Tiles Cached': 'Thẻ giọng nói đã lưu',
    'Ready for communication!': 'Sẵn sàng giao tiếp!',
    'Connecting to neural speech engine...': 'Đang kết nối động cơ giọng nói...',
    'Preparing speech cache...': 'Đang chuẩn bị bộ nhớ giọng nói...',
    'Continue to app': 'Tiếp tục vào ứng dụng',
    'Downloading voice model...': 'Đang tải mô hình giọng nói...',
    'Downloading neural voice model...': 'Đang tải mô hình giọng nói nơ-ron...',
    'Preparing neural speech engine...': 'Đang chuẩn bị động cơ phát âm nơ-ron...',
    'Speech engine ready': 'Động cơ giọng nói đã sẵn sàng',
    'Voice model ready': 'Mô hình giọng nói đã sẵn sàng',
    'Voice': 'Giọng nói',
  },
  zh: {
    'Preparing Your Voice': '正在准备您的专属语音',
    'Preparing your voice...': '正在准备您的专属语音...',
    'Loading Your Voice': '正在载入您的专属语音',
    'Voice Ready!': '语音包已准备就绪！',
    'Downloading neural voice model for offline speech.': '正在下载离线神经网络语音模型。',
    'Voice model ready for communication.': '语音模型已就绪，可随时发音沟通。',
    'Speech Tiles Cached': '已缓存卡片',
    'Ready for communication!': '准备好沟通交流了！',
    'Connecting to neural speech engine...': '正在连接神经网络语音引擎...',
    'Preparing speech cache...': '正在准备发声缓存...',
    'Continue to app': '进入应用',
    'Downloading voice model...': '正在下载语音模型...',
    'Downloading neural voice model...': '正在下载神经网络语音模型...',
    'Preparing neural speech engine...': '正在准备神经网络发声引擎...',
    'Speech engine ready': '语音引擎就绪',
    'Voice model ready': '语音模型已就绪',
    'Voice': '发音角色',
  },
  el: {
    'Preparing Your Voice': 'Προετοιμασία της φωνής σας',
    'Preparing your voice...': 'Προετοιμασία της φωνής σας...',
    'Loading Your Voice': 'Φόρτωση της φωνής σας',
    'Voice Ready!': 'Το πακέτο φωνής είναι έτοιμο!',
    'Downloading neural voice model for offline speech.': 'Λήψη νευρωνικού μοντέλου φωνής για ομιλία χωρίς διαδίκτυο.',
    'Voice model ready for communication.': 'Το μοντέλο φωνής είναι έτοιμο για επικοινωνία.',
    'Speech Tiles Cached': 'Κάρτες αποθηκευμένες',
    'Ready for communication!': 'Έτοιμο για επικοινωνία!',
    'Connecting to neural speech engine...': 'Σύνδεση με τη μηχανή φωνής...',
    'Preparing speech cache...': 'Προετοιμασία μνήμης φωνής...',
    'Continue to app': 'Συνέχεια στην εφαρμογή',
    'Downloading voice model...': 'Λήψη μοντέλου φωνής...',
    'Downloading neural voice model...': 'Λήψη νευρωνικού μοντέλου φωνής...',
    'Preparing neural speech engine...': 'Προετοιμασία νευρωνικής μηχανής ομιλίας...',
    'Speech engine ready': 'Μηχανή φωνής έτοιμη',
    'Voice model ready': 'Το μοντέλο φωνής είναι έτοιμο',
    'Voice': 'Φωνή',
  },
  ja: {
    'Preparing Your Voice': '音声を準備しています',
    'Preparing your voice...': '音声を準備しています...',
    'Loading Your Voice': '音声を読み込んでいます',
    'Voice Ready!': '音声の準備が完了しました！',
    'Downloading neural voice model for offline speech.': 'オフライン音声モデルをダウンロードしています。',
    'Voice model ready for communication.': '音声モデルの準備が完了しました。',
    'Ready for communication!': '準備が完了しました！',
    'Continue to app': 'アプリへ進む',
    'Downloading voice model...': '音声モデルをダウンロード中...',
    'Downloading neural voice model...': '音声モデルをダウンロード中...',
    'Preparing neural speech engine...': '音声エンジンを初期化中...',
    'Speech engine ready': '音声エンジン準備完了',
    'Voice model ready': '音声モデル準備完了',
    'Voice': '音声',
  },
  ko: {
    'Preparing Your Voice': '음성 데이터를 준비하는 중',
    'Preparing your voice...': '음성 데이터를 준비하는 중...',
    'Loading Your Voice': '음성을 불러오는 중',
    'Voice Ready!': '음성 준비 완료!',
    'Downloading neural voice model for offline speech.': '오프라인 음성 모델을 다운로드하는 중입니다.',
    'Voice model ready for communication.': '음성 모델 준비가 완료되었습니다.',
    'Ready for communication!': '의사소통 준비 완료!',
    'Continue to app': '앱으로 이동',
    'Downloading voice model...': '음성 모델 다운로드 중...',
    'Downloading neural voice model...': '음성 모델 다운로드 중...',
    'Preparing neural speech engine...': '음성 엔진 초기화 중...',
    'Speech engine ready': '음성 엔진 준비 완료',
    'Voice model ready': '음성 모델 준비 완료',
    'Voice': '음성',
  },
};

function translateLoadingText(text: string, lang: string): string {
  if (!text) return '';
  const norm = (lang === 'fr_ca' || lang === 'fr-ca') ? 'fr_ca' : (lang === 'zh' || lang.startsWith('zh')) ? 'zh' : lang.substring(0, 2).toLowerCase();
  if (SYNC_LOADING_STRINGS[norm]?.[text]) {
    return SYNC_LOADING_STRINGS[norm][text];
  }
  return t(text, lang);
}

interface AacVoiceLoadingScreenProps {
  isOpen: boolean;
  onComplete: () => void;
  persona?: string;
  language?: string;
}

export const AacVoiceLoadingScreen: React.FC<AacVoiceLoadingScreenProps> = ({
  isOpen,
  onComplete,
  persona = 'amy',
  language = 'en',
}) => {
  const [currentUiLang, setCurrentUiLang] = useState(language || getLanguage() || 'en');
  const [, setRevision] = useState(0);
  const [progress, setProgress] = useState<PreloadProgress>({
    loaded: 0,
    total: 100,
    percent: 0,
    currentPhrase: 'Downloading voice model...',
  });
  const [isFinished, setIsFinished] = useState(false);
  const personaObj = getVoicePersonaById(persona);

  useEffect(() => {
    return subscribeToLanguage((newLang) => {
      setCurrentUiLang(newLang);
      setRevision((r) => r + 1);
    });
  }, []);

  useEffect(() => {
    if (language) {
      setCurrentUiLang(language);
      setRevision((r) => r + 1);
    }
  }, [language]);

  const formatProgressPhrase = (phrase: string): string => {
    if (!phrase) return translateLoadingText('Downloading voice model...', currentUiLang);
    return translateLoadingText(phrase, currentUiLang);
  };

  // Keep a stable ref to onComplete to avoid triggering re-renders or restarting preloads
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const activeOpRef = useRef<string | null>(null);
  const highestPercentRef = useRef(0);
  const highestLoadedRef = useRef(0);

  useEffect(() => {
    if (!isOpen) {
      activeOpRef.current = null;
      setIsFinished(false);
      highestPercentRef.current = 0;
      highestLoadedRef.current = 0;
      setProgress({
        loaded: 0,
        total: 100,
        percent: 0,
        currentPhrase: 'Downloading voice model...',
      });
      return;
    }

    const opKey = `${persona}_${language}`;
    if (activeOpRef.current === opKey) {
      // Already running for this exact persona and language, do not restart
      return;
    }
    activeOpRef.current = opKey;
    setIsFinished(false);
    highestPercentRef.current = 0;
    highestLoadedRef.current = 0;
    setProgress({
      loaded: 0,
      total: 100,
      percent: 0,
      currentPhrase: 'Downloading voice model...',
    });

    let isSubscribed = true;

    // Safety fail-safe threshold: Dismiss gracefully if network connection drops
    let safetyTimer = setTimeout(() => {
      if (!isSubscribed) return;
      console.warn('[Voice Loading Screen] Safety threshold reached, dismissing modal.');
      setIsFinished(true);
      setTimeout(() => {
        if (isSubscribed) {
          onCompleteRef.current?.();
        }
      }, 300);
    }, 90000);

    // Trigger background download of neural voice model
    preloadVoicePack(
      persona,
      language,
      (p) => {
        if (!isSubscribed) return;
        // Keep safety timer fresh while active bytes are downloading
        clearTimeout(safetyTimer);
        safetyTimer = setTimeout(() => {
          if (!isSubscribed) return;
          console.warn('[Voice Loading Screen] Safety threshold reached, dismissing modal.');
          setIsFinished(true);
          setTimeout(() => {
            if (isSubscribed) {
              onCompleteRef.current?.();
            }
          }, 300);
        }, 90000);

        highestLoadedRef.current = Math.max(highestLoadedRef.current, p.loaded);
        highestPercentRef.current = Math.max(highestPercentRef.current, p.percent);
        if (p.percent >= 100 || p.stage === 'ready') {
          setIsFinished(true);
        }
        setProgress({
          loaded: p.loaded,
          total: p.total,
          percent: highestPercentRef.current,
          currentPhrase: p.currentPhrase,
          loadedBytes: p.loadedBytes,
          totalBytes: p.totalBytes,
          stage: p.stage,
        });
      }
    )
      .then((success) => {
        if (!isSubscribed) return;
        clearTimeout(safetyTimer);
        setIsFinished(true);
        if (success) {
          try {
            playChime('complete');
          } catch {}
        }
        setTimeout(() => {
          if (isSubscribed) {
            onCompleteRef.current?.();
          }
        }, 350);
      })
      .catch((err) => {
        if (!isSubscribed) return;
        clearTimeout(safetyTimer);
        console.warn('[Voice Preload Notice]:', err);
        setIsFinished(true);
        onCompleteRef.current?.();
      });

    return () => {
      isSubscribed = false;
      clearTimeout(safetyTimer);
    };
  }, [isOpen, persona, language]);

  if (!isOpen) return null;

  const displayLanguage = language.toUpperCase();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="aac-loading-title"
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-[#2B231D]/85 backdrop-blur-md animate-in fade-in duration-200 select-none"
    >
      <div className="relative w-full max-w-md bg-[#FAF8F5] border-3 border-amber-300 rounded-[32px] p-6 sm:p-8 shadow-[0_25px_60px_rgba(217,119,6,0.25)] text-center overflow-hidden flex flex-col items-center">
        {/* Background glow */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-200/50 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-orange-200/50 rounded-full blur-3xl pointer-events-none" />

        {/* Animated mascot / voice icon badge */}
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-amber-400 to-amber-300 border-3 border-amber-500 shadow-md flex items-center justify-center mb-5 animate-pulse">
          <Mic className="w-10 h-10 text-amber-950" />
          <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-white shadow-xs">
            <Volume2 className="w-4 h-4" />
          </div>
        </div>

        {/* Headline */}
        <h3 id="aac-loading-title" className="text-xl sm:text-2xl font-black text-[#2D241E] tracking-tight">
          {isFinished ? translateLoadingText('Voice Ready!', currentUiLang) : translateLoadingText('Preparing Your Voice', currentUiLang)}
        </h3>
        <p className="text-xs sm:text-sm text-[#7A6C60] font-semibold mt-1 max-w-xs">
          {isFinished
            ? translateLoadingText('Voice model ready for communication.', currentUiLang)
            : translateLoadingText('Downloading neural voice model for offline speech.', currentUiLang)}
        </p>

        {/* Live Progress Bar */}
        <div className="w-full mt-6 space-y-2">
          <div className="flex items-center justify-between text-xs font-black text-amber-950">
            <span className="flex items-center gap-1.5 truncate max-w-[240px]">
              {isFinished ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <Loader2 className="w-3.5 h-3.5 text-amber-600 animate-spin shrink-0" />
              )}
              <span className="truncate">
                {isFinished ? translateLoadingText('Ready for communication!', currentUiLang) : formatProgressPhrase(progress.currentPhrase)}
              </span>
            </span>
            <span className="tabular-nums font-extrabold shrink-0 text-amber-700">
              {progress.percent}%
            </span>
          </div>

          <div className="w-full h-3.5 bg-amber-100 rounded-full overflow-hidden p-0.5 border border-amber-300">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-orange-400 rounded-full transition-all duration-150 ease-out shadow-xs"
              style={{ width: `${Math.min(100, Math.max(4, progress.percent))}%` }}
            />
          </div>
        </div>

        {/* Selected Persona Badge */}
        <div className="mt-5 px-3.5 py-1.5 rounded-full bg-amber-100/80 border border-amber-300 text-amber-950 text-xs font-bold flex items-center gap-2">
          <span>{translateLoadingText('Voice', currentUiLang)}: <strong>{personaObj.name}</strong></span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span className="text-emerald-800 text-[11px] font-black">{displayLanguage}</span>
        </div>

        {/* Manual Dismiss Button if needed */}
        <button
          type="button"
          onClick={() => {
            try { playChime('tap'); } catch {}
            onCompleteRef.current?.();
          }}
          className="mt-6 text-xs text-[#7A6C60] hover:text-[#2D241E] font-bold underline cursor-pointer flex items-center gap-1 transition"
        >
          <span>{translateLoadingText('Continue to app', currentUiLang)}</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
