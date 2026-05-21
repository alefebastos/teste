import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2, Sparkles, AlertCircle, RefreshCw, CheckCircle2, ChevronRight, HelpCircle, Compass, Plus, ArrowRight, Check } from 'lucide-react';
import { Flashcard, NativePhrase } from '../types';
import { speak } from '../utils/speech';
import { NATIVE_PHRASES } from '../data/nativePhrases';

interface ReviewTabProps {
  cards: Flashcard[];
  onReviewCard: (id: string, intervalType: '2m' | '1d' | '5d' | '20d') => void;
  onAddCard: (english: string, portuguese: string) => boolean;
}

export default function ReviewTab({ cards, onReviewCard, onAddCard }: ReviewTabProps) {
  // Main state: 'treino' (Spaced Repetition) or 'minerador' (Sentence Miner)
  const [trainingMode, setTrainingMode] = useState<'treino' | 'minerador'>('treino');

  // --- TREINO (SRS) STATE & FILTERING ---
  const [useAllCards, setUseAllCards] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Common TTS states
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [activeSpeech, setActiveSpeech] = useState<'en' | 'pt' | null>(null);

  // Filter regular user cards to review
  const now = Date.now();
  const dueCards = cards.filter((card) => card.nextReviewAt <= now);
  const currentPool = useAllCards ? cards : dueCards;

  // Track if current pool changed or active card deleted, boundary checks
  useEffect(() => {
    if (currentIndex >= currentPool.length && currentPool.length > 0) {
      setCurrentIndex(Math.max(0, currentPool.length - 1));
    }
  }, [currentPool.length, currentIndex]);

  const activeCard: Flashcard | undefined = currentPool[currentIndex];

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  const speakText = async (e: React.MouseEvent, text: string, lang: 'en-US' | 'pt-BR', langKey: 'en' | 'pt') => {
    e.stopPropagation(); // prevent flipping card when clicking speaker
    if (isSpeaking) return;
    setIsSpeaking(true);
    setActiveSpeech(langKey);
    try {
      await speak(text, lang);
    } finally {
      setIsSpeaking(false);
      setActiveSpeech(null);
    }
  };

  const handleRespond = (intervalType: '2m' | '1d' | '5d' | '20d') => {
    if (!activeCard) return;

    // Trigger state callbacks
    onReviewCard(activeCard.id, intervalType);

    // Reset card flip and transition state
    setIsFlipped(false);

    if (useAllCards) {
      if (currentIndex < currentPool.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else {
        setCurrentIndex(0);
      }
    } else {
      // Due cards pool: Since the processed card has been pushed into the future,
      // the pool size shrinks by 1. We keep currentIndex the same (which automatically points to the next due card)
      // unless we were on the very last item of the list, in which case we go down or end.
      if (currentIndex >= currentPool.length - 1) {
        setCurrentIndex(0);
      }
    }
  };

  // --- MINERADOR DE FRASES (SENTENCE MINER) STATE & FILTERING ---
  const [minerLevel, setMinerLevel] = useState<'facil' | 'medio' | 'dificil'>('facil');
  const [minerIndex, setMinerIndex] = useState(0);
  const [minerNotification, setMinerNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Filter native phrases based on depth difficulty level
  const minerPool = NATIVE_PHRASES.filter((phrase) => phrase.level === minerLevel);
  const activeNativePhrase: NativePhrase | undefined = minerPool[minerIndex];

  // Auto-clear notification toast
  useEffect(() => {
    if (minerNotification) {
      const timer = setTimeout(() => {
        setMinerNotification(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [minerNotification]);

  // Keep miner index inside bounds if difficulty level changes
  useEffect(() => {
    setMinerIndex(0);
    setIsFlipped(false);
  }, [minerLevel, trainingMode]);

  // Action: Copy/Import native card into "Treino"
  const handleAddNativeToTreino = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeNativePhrase) return;

    const success = onAddCard(activeNativePhrase.english, activeNativePhrase.portuguese);

    if (success) {
      setMinerNotification({
        type: 'success',
        message: `Adicionado ao Treino! "${activeNativePhrase.english}" já está no seu deck.`
      });
      
      // Animate flip back smoothly and transition to next phrase in database
      setIsFlipped(false);
      setTimeout(() => {
        setMinerIndex((prev) => (prev + 1) % minerPool.length);
      }, 250);
    } else {
      setMinerNotification({
        type: 'error',
        message: 'Esta frase já está cadastrada no seu painel de estudos.'
      });
    }
  };

  // Action: Skip native phrase
  const handleSkipNativePhrase = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsFlipped(false);
    
    // Quick layout delay or instant transfer
    setTimeout(() => {
      setMinerIndex((prev) => (prev + 1) % minerPool.length);
    }, 150);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 animate-fade-in">
      
      {/* 1. MODALITY TABS (Treino vs Minerador) */}
      <div className="w-full max-w-lg mx-auto bg-slate-100/80 p-1 rounded-2xl flex border border-slate-200/60 shadow-xs">
        <button
          onClick={() => {
            setTrainingMode('treino');
            setIsFlipped(false);
          }}
          className={`flex-1 py-3 text-center rounded-xl font-bold text-xs transition-all tracking-wider uppercase cursor-pointer flex items-center justify-center gap-2 ${
            trainingMode === 'treino'
              ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/50'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-indigo-500" />
          Treino
        </button>
        <button
          onClick={() => {
            setTrainingMode('minerador');
            setIsFlipped(false);
          }}
          className={`flex-1 py-3 text-center rounded-xl font-bold text-xs transition-all tracking-wider uppercase cursor-pointer flex items-center justify-center gap-2 ${
            trainingMode === 'minerador'
              ? 'bg-white text-indigo-600 shadow-sm border border-slate-200/50'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Compass className="w-4 h-4 text-indigo-500" />
          Minerador de Frases
        </button>
      </div>

      {/* --- SHOW MODALITY: TREINO (Original SRS Interface) --- */}
      {trainingMode === 'treino' && (
        <div className="space-y-6">
          {cards.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-150 p-8 md:p-12 text-center shadow-[0_20px_50px_rgba(0,0,0,0.03)] max-w-lg mx-auto animate-fade-in">
              <div className="h-16 w-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6 border border-indigo-100">
                <Sparkles className="h-8 w-8" />
              </div>
              <h2 className="text-xl font-bold text-slate-800 mb-2">Sem Cards Disponíveis</h2>
              <p className="text-xs text-slate-400 font-medium mb-6 leading-relaxed">
                Você não possui nenhum card de estudo no momento. Insira novas palavras ou frases na aba de <strong>Configuração</strong> ou adicione frases nativas usando o <strong>Minerador de Frases</strong>!
              </p>
            </div>
          ) : currentPool.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-150 p-8 md:p-12 text-center shadow-[0_20px_50px_rgba(0,0,0,0.03)] max-w-lg mx-auto animate-fade-in">
              <div className="h-16 w-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-100">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Tudo Pronto por Hoje! 🚀</h2>
              <p className="text-xs text-slate-400 font-medium mb-8 leading-relaxed">
                Parabéns! Você revisou todos os seus cards agendados para este momento. Continue estudando para fixar o vocabulário!
              </p>

              <div className="space-y-3">
                <button
                  id="study-all-mode-btn"
                  type="button"
                  onClick={() => {
                    setUseAllCards(true);
                    setCurrentIndex(0);
                    setIsFlipped(false);
                  }}
                  className="w-full py-3.5 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-all shadow-sm cursor-pointer flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider"
                >
                  <RefreshCw className="h-4 w-4" />
                  Ativar Modo Treino Livre (Rever todos os cards)
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Informações da sessão / Progress Bar */}
              <div className="w-full max-w-lg mx-auto space-y-4">
                <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-[0.2em]">
                  <span>{useAllCards ? 'Treino Livre (Tudo)' : 'Sessão de Treino'}</span>
                  <span>{currentIndex + 1} / {currentPool.length} Cards</span>
                </div>
                <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                  <div 
                    className="bg-indigo-500 h-full transition-all duration-300"
                    style={{ width: `${((currentIndex + 1) / currentPool.length) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Card principal */}
              <div className="perspective-1000 w-full min-h-[340px]">
                <motion.div
                  id="flashcard-container"
                  onClick={handleFlip}
                  className={`w-full min-h-[340px] rounded-3xl cursor-pointer shadow-[0_20px_50px_rgba(0,0,0,0.05)] border select-none relative transition-all duration-500 transform-style-3d ${
                    isFlipped ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-100 hover:border-indigo-200'
                  }`}
                  animate={{ rotateY: isFlipped ? 180 : 0 }}
                  transition={{ duration: 0.4, ease: 'easeInOut' }}
                >
                  {/* Lado da Frente (Inglês) */}
                  <div className="absolute inset-0 backface-hidden flex flex-col justify-between p-10">
                    <div className="space-y-4">
                      <div>
                        <span className="text-xs font-black uppercase tracking-widest text-indigo-400">Inglês (EUA)</span>
                        <div className="flex items-start justify-between gap-4 mt-2">
                          <h2 className="text-2xl md:text-3xl font-medium text-slate-800 tracking-tight leading-relaxed max-h-[140px] overflow-y-auto pr-2">
                            {activeCard?.english}
                          </h2>
                          <button
                            id="speak-english-card-btn"
                            onClick={(e) => speakText(e, activeCard?.english || '', 'en-US', 'en')}
                            disabled={isSpeaking && activeSpeech === 'en'}
                            className={`p-2 hover:bg-slate-50 rounded-full text-indigo-600 transition-all shrink-0 ${
                              isSpeaking && activeSpeech === 'en' ? 'bg-slate-100 animate-pulse' : ''
                            }`}
                            title="Ouvir em Inglês"
                          >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="text-center font-bold text-[10px] text-slate-350 uppercase tracking-widest flex items-center justify-center gap-1">
                      <span>Clique p/ revelar tradução</span>
                      <ChevronRight className="h-3 w-3 text-slate-350" />
                    </div>
                  </div>

                  {/* Lado de Trás (Português) */}
                  <div className="absolute inset-0 backface-hidden rotateY-180 flex flex-col justify-between p-10 bg-slate-50/40">
                    <div className="space-y-4">
                      <div>
                        <span className="text-xs font-black uppercase tracking-widest text-indigo-400">Inglês (EUA)</span>
                        <div className="flex items-center justify-between gap-4 mt-1">
                          <p className="text-base font-semibold text-slate-700">{activeCard?.english}</p>
                          <button
                            id="speak-english-back-btn"
                            onClick={(e) => speakText(e, activeCard?.english || '', 'en-US', 'en')}
                            disabled={isSpeaking && activeSpeech === 'en'}
                            className="p-1 text-indigo-500 hover:text-indigo-750 hover:bg-slate-100/60 rounded"
                            title="Ouvir original em Inglês"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      <div className="h-px bg-slate-200 w-full"></div>

                      <div>
                        <span className="text-xs font-black uppercase tracking-widest text-emerald-500">Português (BR)</span>
                        <div className="flex items-start justify-between gap-4 mt-1">
                          <p className="text-xl md:text-2xl font-light text-slate-600 italic leading-relaxed max-h-[110px] overflow-y-auto">
                            {activeCard?.portuguese}
                          </p>
                          <button
                            id="speak-portuguese-card-btn"
                            onClick={(e) => speakText(e, activeCard?.portuguese || '', 'pt-BR', 'pt')}
                            disabled={isSpeaking && activeSpeech === 'pt'}
                            className={`p-2 hover:bg-slate-100 rounded-full text-emerald-500 transition-all shrink-0 ${
                              isSpeaking && activeSpeech === 'pt' ? 'bg-slate-50 animate-pulse' : ''
                            }`}
                            title="Ouvir em Português BR"
                          >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-[9px] text-slate-350 pr-1">
                      <span>ID: CARD_{activeCard?.id.slice(0, 6).toUpperCase()}</span>
                      <span className="uppercase font-bold tracking-wider">Clique para ocultar</span>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Interval Buttons */}
              <AnimatePresence mode="wait">
                {isFlipped ? (
                  <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    className="space-y-4"
                  >
                    <div className="text-center">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Selecione o próximo intervalo de treino:
                      </p>
                    </div>

                    <div className="w-full max-w-2xl flex justify-center gap-3 sm:gap-4 md:gap-6">
                      <button
                        id="btn-schedule-2m"
                        onClick={() => handleRespond('2m')}
                        className="flex-1 py-4 px-3 bg-white border border-slate-200 rounded-2xl flex flex-col items-center gap-1 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.01)]"
                      >
                        <span className="text-base font-bold text-slate-800">Difícil</span>
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">2 Minutos</span>
                      </button>

                      <button
                        id="btn-schedule-1d"
                        onClick={() => handleRespond('1d')}
                        className="flex-1 py-4 px-3 bg-white border border-slate-200 rounded-2xl flex flex-col items-center gap-1 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.01)]"
                      >
                        <span className="text-base font-bold text-slate-800">Fácil</span>
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">1 Dia</span>
                      </button>

                      <button
                        id="btn-schedule-5d"
                        onClick={() => handleRespond('5d')}
                        className="flex-1 py-4 px-3 bg-white border border-slate-200 rounded-2xl flex flex-col items-center gap-1 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.01)]"
                      >
                        <span className="text-base font-bold text-slate-800">Muito Fácil</span>
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">5 Dias</span>
                      </button>

                      <button
                        id="btn-schedule-20d"
                        onClick={() => handleRespond('20d')}
                        className="flex-1 py-4 px-3 bg-white border border-slate-200 rounded-2xl flex flex-col items-center gap-1 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.01)]"
                      >
                        <span className="text-base font-bold text-slate-800">Dominado</span>
                        <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">20 Dias</span>
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-indigo-50/30 border border-indigo-100 p-4 rounded-2xl flex items-start gap-3"
                  >
                    <HelpCircle className="h-5 w-5 text-indigo-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-indigo-900 leading-relaxed font-semibold">
                      Force o seu cérebro a recuperar o significado em português antes de virar. Clique no ícone de som para praticar o listening nativo americano.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Voltar para cards se em Treino Livre */}
              {useAllCards && dueCards.length > 0 && (
                <div className="pt-2 text-center">
                  <button
                    id="back-to-due-reviews-btn"
                    type="button"
                    onClick={() => {
                      setUseAllCards(false);
                      setCurrentIndex(0);
                      setIsFlipped(false);
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-indigo-600 bg-white hover:bg-indigo-50/20 px-3 py-1.5 rounded-lg border border-slate-200 inline-flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-indigo-500" />
                    Voltar para Cards Agendados ({dueCards.length} pendentes)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* --- SHOW MODALITY: MINERADOR DE FRASES (Natural/Native Bank Explorer) --- */}
      {trainingMode === 'minerador' && (
        <div className="space-y-6">
          
          {/* 3 Níveis Selector */}
          <div className="w-full max-w-lg mx-auto flex gap-2 justify-center">
            {(['facil', 'medio', 'dificil'] as const).map((lvl) => {
              const label = lvl === 'facil' ? 'Fácil' : lvl === 'medio' ? 'Médio' : 'Difícil';
              const limit = lvl === 'facil' ? 'até 3 palavras' : lvl === 'medio' ? 'até 5 palavras' : 'até 8 palavras';
              const detail = lvl === 'facil' ? 'Cotidiano' : lvl === 'medio' ? 'Comum' : 'Complexas';
              const isActive = minerLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setMinerLevel(lvl);
                  }}
                  className={`flex-1 py-2 px-1 rounded-xl border text-center cursor-pointer transition-all ${
                    isActive
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm font-bold'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-350 hover:bg-slate-50 font-semibold'
                  }`}
                >
                  <div className="text-xs font-bold">{label}</div>
                  <div className={`text-[9px] uppercase tracking-wider font-extrabold mt-0.5 opacity-90 ${isActive ? 'text-indigo-100 font-black' : 'text-slate-400 font-semibold'}`}>
                    {limit}
                  </div>
                  <div className={`text-[7.5px] font-medium leading-none mt-1 ${isActive ? 'text-indigo-200' : 'text-slate-350'}`}>
                    {detail}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Phrase Card Display */}
          {activeNativePhrase ? (
            <div className="space-y-6 animate-fade-in">
              
              {/* Miner Index Progress Indicator */}
              <div className="w-full max-w-md mx-auto flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">
                <span>Explorando Banco Nativo</span>
                <span>Frase {minerIndex + 1} de {minerPool.length}</span>
              </div>

              {/* Miner Card */}
              <div className="perspective-1000 w-full min-h-[340px]">
                <motion.div
                  id="minercard-container"
                  onClick={handleFlip}
                  className={`w-full min-h-[340px] rounded-3xl cursor-pointer shadow-[0_20px_50px_rgba(0,0,0,0.05)] border select-none relative transition-all duration-500 transform-style-3d ${
                    isFlipped ? 'bg-indigo-50/15 border-indigo-150/85' : 'bg-white border-slate-100 hover:border-indigo-200'
                  }`}
                  animate={{ rotateY: isFlipped ? 180 : 0 }}
                  transition={{ duration: 0.4, ease: 'easeInOut' }}
                >
                  {/* Lado da Frente (Inglês) */}
                  <div className="absolute inset-0 backface-hidden flex flex-col justify-between p-10">
                    <div className="space-y-4">
                      <div>
                        <span className="text-xs font-black uppercase tracking-widest text-indigo-500 bg-indigo-50 px-2.5 py-1 rounded-lg">Minerador</span>
                        <div className="flex items-start justify-between gap-4 mt-4">
                          <h2 className="text-2xl md:text-3xl font-medium text-slate-800 tracking-tight leading-relaxed max-h-[145px] overflow-y-auto pr-2">
                            {activeNativePhrase.english}
                          </h2>
                          <button
                            onClick={(e) => speakText(e, activeNativePhrase.english, 'en-US', 'en')}
                            disabled={isSpeaking && activeSpeech === 'en'}
                            className={`p-2.5 hover:bg-slate-50 rounded-full text-indigo-600 transition-all shrink-0 border border-slate-100 shadow-2xs ${
                              isSpeaking && activeSpeech === 'en' ? 'bg-slate-100 animate-pulse scale-105' : 'bg-white'
                            }`}
                            title="Ouvir em Inglês Nativo (EUA)"
                          >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="text-center font-bold text-[10px] text-slate-350 uppercase tracking-widest flex items-center justify-center gap-1">
                      <span>Clique p/ ver o significado</span>
                      <ChevronRight className="h-3 w-3 text-slate-350" />
                    </div>
                  </div>

                  {/* Lado de Trás (Português) */}
                  <div className="absolute inset-0 backface-hidden rotateY-180 flex flex-col justify-between p-10 bg-slate-50/40">
                    <div className="space-y-4">
                      <div>
                        <span className="text-xs font-black uppercase tracking-widest text-indigo-400">Inglês Natural</span>
                        <div className="flex items-center justify-between gap-4 mt-1">
                          <p className="text-base font-semibold text-slate-700">{activeNativePhrase.english}</p>
                          <button
                            onClick={(e) => speakText(e, activeNativePhrase.english, 'en-US', 'en')}
                            disabled={isSpeaking && activeSpeech === 'en'}
                            className="p-1 text-indigo-500 hover:text-indigo-750 hover:bg-slate-100/60 rounded"
                            title="Ouvir em Inglês"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                            </svg>
                          </button>
                        </div>
                      </div>

                      <div className="h-px bg-slate-200 w-full"></div>

                      <div>
                        <span className="text-xs font-black uppercase tracking-widest text-emerald-500">Significado (BR)</span>
                        <div className="flex items-start justify-between gap-4 mt-1">
                          <p className="text-xl md:text-2xl font-light text-slate-600 italic leading-relaxed max-h-[110px] overflow-y-auto">
                            {activeNativePhrase.portuguese}
                          </p>
                          <button
                            onClick={(e) => speakText(e, activeNativePhrase.portuguese, 'pt-BR', 'pt')}
                            disabled={isSpeaking && activeSpeech === 'pt'}
                            className={`p-2 hover:bg-slate-100 rounded-full text-emerald-500 transition-all shrink-0 ${
                              isSpeaking && activeSpeech === 'pt' ? 'bg-slate-200 animate-pulse' : ''
                            }`}
                            title="Ouvir Tradução"
                          >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-[9px] text-slate-350 pr-1">
                      <span>NÍVEL: {activeNativePhrase.level.toUpperCase()}</span>
                      <span className="uppercase font-bold tracking-wider">Clique para ocultar</span>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Miner Actions: Marcar Treino & Pular */}
              <div className="flex flex-col gap-3">
                
                {/* Notification toast specific to mining */}
                <AnimatePresence mode="wait">
                  {minerNotification && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className={`p-3.5 rounded-2xl border text-center text-xs font-bold leading-none ${
                        minerNotification.type === 'success'
                          ? 'bg-emerald-50 border-emerald-150 text-emerald-800'
                          : 'bg-rose-50 border-rose-150 text-rose-800'
                      }`}
                    >
                      {minerNotification.message}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Primary controls */}
                <div className="flex gap-4">
                  <button
                    onClick={handleAddNativeToTreino}
                    type="button"
                    className="flex-1 py-4 px-6 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl flex items-center justify-center gap-2.5 transition-all shadow-md font-bold text-sm cursor-pointer border border-emerald-500/30"
                  >
                    <Plus className="w-4 h-4 text-emerald-100" />
                    Adicionar ao Treino
                  </button>

                  <button
                    onClick={handleSkipNativePhrase}
                    type="button"
                    className="flex-1 py-4 px-6 bg-slate-50 hover:bg-slate-100 text-slate-650 border border-slate-200/90 rounded-2xl flex items-center justify-center gap-2 transition-all font-bold text-sm cursor-pointer shadow-2xs"
                  >
                    Pular Frase
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </button>
                </div>

                {/* Info block for mining mode */}
                <div className="bg-indigo-50/20 border border-indigo-100/60 p-4 rounded-2xl flex items-start gap-3 mt-1">
                  <HelpCircle className="h-5 w-5 text-indigo-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-indigo-900 leading-relaxed font-semibold">
                    Explore expressões autênticas e naturais do cotidiano dos falantes nativos. Clique em <strong>Adicionar ao Treino</strong> para importar a frase para o seu deck de estudos imediato por repetição espaçada!
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400">
              Nenhuma frase disponível para este nível de dificuldade.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
