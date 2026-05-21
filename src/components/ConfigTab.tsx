import React, { useState } from 'react';
import { Plus, Trash2, Volume2, Search, RotateCcw, Sparkles, AlertCircle } from 'lucide-react';
import { Flashcard } from '../types';
import { speak } from '../utils/speech';

interface ConfigTabProps {
  cards: Flashcard[];
  onAddCard: (english: string, portuguese: string) => void;
  onDeleteCard: (id: string) => void;
  onResetDefaults: () => void;
}

export default function ConfigTab({ cards, onAddCard, onDeleteCard, onResetDefaults }: ConfigTabProps) {
  const [englishText, setEnglishText] = useState('');
  const [portugueseText, setPortugueseText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speakingLang, setSpeakingLang] = useState<'en' | 'pt' | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!englishText.trim() || !portugueseText.trim()) {
      setNotification({
        type: 'error',
        message: 'Por favor, preencha tanto a frase em inglês quanto a tradução.',
      });
      return;
    }

    onAddCard(englishText.trim(), portugueseText.trim());
    setEnglishText('');
    setPortugueseText('');
    setNotification({
      type: 'success',
      message: 'Card adicionado com sucesso! Pronto para ser treinado.',
    });

    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const handleSpeak = async (text: string, lang: 'en-US' | 'pt-BR', cardId: string, langKey: 'en' | 'pt') => {
    setSpeakingId(cardId);
    setSpeakingLang(langKey);
    try {
      await speak(text, lang);
    } finally {
      setSpeakingId(null);
      setSpeakingLang(null);
    }
  };

  const filteredCards = cards.filter(card =>
    card.english.toLowerCase().includes(searchQuery.toLowerCase()) ||
    card.portuguese.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatReviewTime = (timestamp: number) => {
    const now = Date.now();
    const diff = timestamp - now;

    if (diff <= 0) {
      return 'Pronto para treinar!';
    }

    const minutes = Math.ceil(diff / 60000);
    if (minutes < 60) {
      return `Em ${minutes} min${minutes === 1 ? '' : 's'}`;
    }

    const hours = Math.ceil(diff / 3600000);
    if (hours < 24) {
      return `Em ${hours}h`;
    }

    const days = Math.ceil(diff / 86400000);
    return `Em ${days} dia${days === 1 ? '' : 's'}`;
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Container principal para Form e Estatísticas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Formulário de Cadastro de Cards */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-105 p-6 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.03)]">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight leading-tight">Adicionar Novo Card</h2>
              <p className="text-xs text-slate-500 font-medium">Crie perguntas em inglês com traduções em português brasileiro.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="english-input" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Frase ou Palavra em Inglês 🇺🇸
              </label>
              <textarea
                id="english-input"
                rows={3}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-800 bg-slate-50/50 placeholder-slate-400 focus:bg-white transition-all text-base resize-none"
                placeholder="Ex: Good morning, how can I help you today?"
                value={englishText}
                onChange={(e) => setEnglishText(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="portuguese-input" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Tradução em Português BR 🇧🇷
              </label>
              <textarea
                id="portuguese-input"
                rows={3}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-slate-800 bg-slate-50/50 placeholder-slate-400 focus:bg-white transition-all text-base resize-none"
                placeholder="Ex: Bom dia, como posso te ajudar hoje?"
                value={portugueseText}
                onChange={(e) => setPortugueseText(e.target.value)}
              />
            </div>

            {notification && (
              <div className={`p-4 rounded-xl flex items-start gap-3 border ${
                notification.type === 'success' 
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-150' 
                  : 'bg-red-50 text-red-850 border-red-150'
              }`}>
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <span className="text-sm font-medium">{notification.message}</span>
              </div>
            )}

            <button
              id="add-card-btn"
              type="submit"
              className="w-full sm:w-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 text-sm"
            >
              <Plus className="h-4 w-4" />
              Salvar Card
            </button>
          </form>
        </div>

        {/* Estatísticas e Informações */}
        <div className="bg-slate-50 rounded-3xl border border-slate-200/80 p-6 flex flex-col justify-between shadow-2xs">
          <div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Seus Estudos</h3>
            <p className="text-xs text-slate-400 mb-6 font-medium leading-relaxed">
              Utilize o método de <strong>Repetição Espaçada</strong> (Spaced Repetition) para fixar o vocabulário a longo prazo.
            </p>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-[0_4px_12px_rgba(0,0,0,0.01)]">
                <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total</span>
                <span className="text-2xl font-bold text-slate-800">{cards.length}</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-150 shadow-[0_4px_12px_rgba(0,0,0,0.01)]">
                <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider">Pendentes</span>
                <span className="text-2xl font-bold text-indigo-600">
                  {cards.filter(c => c.nextReviewAt <= Date.now()).length}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-500 border-t border-slate-200 pt-4 font-medium">
              <p className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 bg-rose-500 rounded-full"></span>
                <strong>Difícil (2m):</strong> Ótimo para revisar erros imediatos.
              </p>
              <p className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 bg-indigo-500 rounded-full"></span>
                <strong>Fácil (1dia):</strong> Consolidação de curto prazo.
              </p>
              <p className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 bg-amber-500 rounded-full"></span>
                <strong>Muito Fácil (5dias):</strong> Memória de médio prazo.
              </p>
              <p className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 bg-purple-500 rounded-full"></span>
                <strong>Dominado (20dias):</strong> Domínio definitivo da estrutura.
              </p>
            </div>
          </div>

          <button
            id="reset-presets-btn"
            type="button"
            onClick={onResetDefaults}
            className="mt-8 flex items-center justify-center gap-2 text-xs font-bold text-slate-600 hover:text-red-650 bg-white hover:bg-slate-100/60 py-3 px-4 rounded-xl border border-slate-200 transition-all cursor-pointer shadow-2xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar Cards Padrão
          </button>
        </div>
      </div>

      {/* Listagem de Cards salvos */}
      <div className="bg-white rounded-3xl border border-slate-105 p-6 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-800 tracking-tight">Gerenciar Cards ({filteredCards.length})</h2>
            <p className="text-xs text-slate-400 font-medium">Busque, delete ou confira a pronúncia dos seus cards.</p>
          </div>
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              id="search-cards-input"
              type="text"
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-xs text-slate-850 placeholder-slate-400"
              placeholder="Pesquisar frase ou tradução..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {filteredCards.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-slate-250 rounded-2xl bg-slate-50/50">
            <p className="text-slate-450 font-medium text-xs max-w-md mx-auto leading-relaxed">
              Nenhum card encontrado. {searchQuery ? 'Tente buscar por termos diferentes ou' : 'Comece a preencher o formulário acima para'} cadastrar seu primeiro card.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-slate-500 font-medium">
              <thead className="bg-slate-50 font-bold text-slate-400 uppercase tracking-widest text-[9px] border-b border-slate-200">
                <tr>
                  <th scope="col" className="px-6 py-4">Frase em Inglês (Pronúncia)</th>
                  <th scope="col" className="px-6 py-4">Tradução em Português BR</th>
                  <th scope="col" className="px-6 py-4 text-center">Status de Treino</th>
                  <th scope="col" className="px-6 py-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
                {filteredCards.map((card) => (
                  <tr key={card.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="px-6 py-4 font-normal text-slate-900 max-w-xs md:max-w-md break-words">
                      <div className="space-y-2">
                        <div className="text-slate-800 font-semibold">{card.english}</div>
                        <button
                          id={`speak-en-btn-${card.id}`}
                          onClick={() => handleSpeak(card.english, 'en-US', card.id, 'en')}
                          disabled={speakingId === card.id && speakingLang === 'en'}
                          className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md transition-all border ${
                            speakingId === card.id && speakingLang === 'en'
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-200 animate-pulse'
                              : 'text-indigo-600 bg-indigo-50/20 border-slate-200 hover:border-indigo-200 hover:bg-indigo-50/30'
                          }`}
                        >
                          <Volume2 className="h-3.5 w-3.5 text-indigo-500" />
                          Ouvir US
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 max-w-xs break-words">
                      <div className="space-y-2">
                        <div className="text-slate-600 italic font-light">{card.portuguese}</div>
                        <button
                          id={`speak-pt-btn-${card.id}`}
                          onClick={() => handleSpeak(card.portuguese, 'pt-BR', card.id, 'pt')}
                          disabled={speakingId === card.id && speakingLang === 'pt'}
                          className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md transition-all border ${
                            speakingId === card.id && speakingLang === 'pt'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-250 animate-pulse'
                              : 'text-emerald-600 bg-emerald-50/20 border-slate-200 hover:border-emerald-250 hover:bg-emerald-50/30'
                          }`}
                        >
                          <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                          Ouvir BR
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full border ${
                        card.nextReviewAt <= Date.now()
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-150'
                          : 'bg-indigo-50 text-indigo-700 border-indigo-150'
                      }`}>
                        {formatReviewTime(card.nextReviewAt)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap text-slate-400">
                      <button
                        id={`delete-card-${card.id}`}
                        onClick={() => onDeleteCard(card.id)}
                        className="text-slate-400 hover:text-red-650 p-2 hover:bg-slate-100 rounded-xl transition-all inline-block cursor-pointer"
                        title="Deletar card"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
