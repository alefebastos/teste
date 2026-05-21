import { useState, useEffect, useRef, FormEvent, MouseEvent } from 'react';
import { BookOpen, Sliders, Languages, Award, User, Plus, Trash2, ChevronDown, Check, Users } from 'lucide-react';
import { Flashcard, UserProfile } from './types';
import ConfigTab from './components/ConfigTab';
import ReviewTab from './components/ReviewTab';

const PROFILES_STORAGE_KEY = 'spaced_repetition_profiles_v1';
const ACTIVE_PROFILE_KEY = 'spaced_repetition_active_profile_id_v1';

// Pre-populate with high-value default flashcards to show immediate utility on startup
const DEFAULT_PRESET_CARDS: Flashcard[] = [
  {
    id: 'default-1',
    english: "By the way, what do you do for a living?",
    portuguese: "A propósito, o que você faz da vida? (Qual é o seu trabalho?)",
    createdAt: Date.now(),
    nextReviewAt: Date.now(), // Due immediately
    intervalType: '2m',
    streak: 0
  },
  {
    id: 'default-2',
    english: "Let's grab a cup of coffee and catch up.",
    portuguese: "Vamos tomar um café e colocar o papo em dia.",
    createdAt: Date.now(),
    nextReviewAt: Date.now(), // Due immediately
    intervalType: '2m',
    streak: 0
  },
  {
    id: 'default-3',
    english: "Could you give me a hand with this task?",
    portuguese: "Você poderia me dar uma mãozinha com essa tarefa?",
    createdAt: Date.now(),
    nextReviewAt: Date.now(), // Due immediately
    intervalType: '2m',
    streak: 0
  },
  {
    id: 'default-4',
    english: "In the meantime, feel free to make yourself at home.",
    portuguese: "Enquanto isso, sinta-se à vontade para se sentir em casa.",
    createdAt: Date.now(),
    nextReviewAt: Date.now(), // Due immediately
    intervalType: '2m',
    streak: 0
  },
  {
    id: 'default-5',
    english: "I spent the whole afternoon studying English expressions.",
    portuguese: "Eu passei a tarde inteira estudando expressões em inglês.",
    createdAt: Date.now(),
    nextReviewAt: Date.now(), // Due immediately
    intervalType: '2m',
    streak: 0
  },
  {
    id: 'default-6',
    english: "How have you been lately? We should meet up soon.",
    portuguese: "Como você tem estado ultimamente? Nós deveríamos nos encontrar logo.",
    createdAt: Date.now(),
    nextReviewAt: Date.now(), // Due immediately
    intervalType: '2m',
    streak: 0
  },
  {
    id: 'default-7',
    english: "Don't worry, it's up to you now.",
    portuguese: "Não se preocupe, a decisão é sua agora (fica a seu critério).",
    createdAt: Date.now(),
    nextReviewAt: Date.now(), // Due immediately
    intervalType: '2m',
    streak: 0
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'treino' | 'configuracao'>('treino');
  const [cards, setCards] = useState<Flashcard[]>([]);

  // Profiles states
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Close profile menu dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [profileMenuRef]);

  // Load profiles from local storage on mount
  useEffect(() => {
    const storedProfiles = localStorage.getItem(PROFILES_STORAGE_KEY);
    let loadedProfiles: UserProfile[] = [];
    if (storedProfiles) {
      try {
        loadedProfiles = JSON.parse(storedProfiles);
      } catch (e) {
        console.error('Failed to parse profiles:', e);
      }
    }
    
    if (loadedProfiles.length === 0) {
      loadedProfiles = [{
        id: 'profile-default',
        name: 'Principal',
        createdAt: Date.now()
      }];
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(loadedProfiles));
    }
    setProfiles(loadedProfiles);

    const storedActiveId = localStorage.getItem(ACTIVE_PROFILE_KEY);
    if (storedActiveId && loadedProfiles.some(p => p.id === storedActiveId)) {
      setActiveProfileId(storedActiveId);
    } else {
      setActiveProfileId(loadedProfiles[0].id);
      localStorage.setItem(ACTIVE_PROFILE_KEY, loadedProfiles[0].id);
    }
  }, []);

  // Sync and load flashcards whenever activeProfileId changes
  useEffect(() => {
    if (!activeProfileId) return;
    const cardsKey = `spaced_repetition_flashcards_v1_profile_${activeProfileId}`;
    const stored = localStorage.getItem(cardsKey);
    if (stored) {
      try {
        setCards(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to parse profile cards, using defaults:', e);
        setCards(DEFAULT_PRESET_CARDS);
        localStorage.setItem(cardsKey, JSON.stringify(DEFAULT_PRESET_CARDS));
      }
    } else {
      // Inoculate new profiles with our intuitive defaults so they're not fully empty
      setCards(DEFAULT_PRESET_CARDS);
      localStorage.setItem(cardsKey, JSON.stringify(DEFAULT_PRESET_CARDS));
    }
  }, [activeProfileId]);

  // Save cards changes helper under the current profile's namespace
  const saveCards = (updatedCards: Flashcard[]) => {
    setCards(updatedCards);
    if (activeProfileId) {
      localStorage.setItem(`spaced_repetition_flashcards_v1_profile_${activeProfileId}`, JSON.stringify(updatedCards));
    }
  };

  // Add new word or phrase as a card
  const handleAddCard = (english: string, portuguese: string): boolean => {
    const cleanEng = english.trim().toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"");
    const exists = cards.some(
      (c) => c.english.trim().toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"") === cleanEng
    );

    if (exists) {
      return false;
    }

    const newCard: Flashcard = {
      id: `card-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      english: english.trim(),
      portuguese: portuguese.trim(),
      createdAt: Date.now(),
      nextReviewAt: Date.now(), // New cards are immediately ready for testing
      streak: 0
    };
    saveCards([newCard, ...cards]);
    return true;
  };

  // Delete card safely
  const handleDeleteCard = (id: string) => {
    const updated = cards.filter(card => card.id !== id);
    saveCards(updated);
  };

  // Restore defaults for current profile
  const handleResetDefaults = () => {
    if (window.confirm('Tem certeza que deseja restaurar as frases padrão deste perfil? Isso irá sobrescrever as frases cadastradas neste perfil específico.')) {
      saveCards(DEFAULT_PRESET_CARDS);
    }
  };

  // Create a new customized user profile
  const handleCreateProfile = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newProfileName.trim();
    if (!trimmed) return;
    const newProfile: UserProfile = {
      id: `profile-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: trimmed,
      createdAt: Date.now()
    };
    const updated = [...profiles, newProfile];
    setProfiles(updated);
    localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(updated));
    setActiveProfileId(newProfile.id);
    localStorage.setItem(ACTIVE_PROFILE_KEY, newProfile.id);
    setNewProfileName('');
    setIsProfileMenuOpen(false);
  };

  // Delete an existing student profile and its card database
  const handleDeleteProfile = (id: string, event: MouseEvent) => {
    event.stopPropagation();
    if (profiles.length <= 1) {
      alert('Você precisa manter pelo menos um perfil de acesso.');
      return;
    }
    
    const profileToDelete = profiles.find(p => p.id === id);
    if (window.confirm(`Tem certeza que deseja excluir o perfil "${profileToDelete?.name}"? Todas as frases cadastradas e progressos de estudo dele serão permanentemente deletados.`)) {
      const updated = profiles.filter(p => p.id !== id);
      setProfiles(updated);
      localStorage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(updated));
      
      // Clean up cards storage for deleted profile
      localStorage.removeItem(`spaced_repetition_flashcards_v1_profile_${id}`);

      // Auto fallback to remaining profiles
      if (activeProfileId === id) {
        const nextProfile = updated[0];
        setActiveProfileId(nextProfile.id);
        localStorage.setItem(ACTIVE_PROFILE_KEY, nextProfile.id);
      }
    }
  };

  // Select profile
  const selectProfile = (id: string) => {
    setActiveProfileId(id);
    localStorage.setItem(ACTIVE_PROFILE_KEY, id);
    setIsProfileMenuOpen(false);
  };

  // Main spaced repetition calculation
  const handleReviewCard = (id: string, intervalType: '2m' | '1d' | '5d' | '20d') => {
    const now = Date.now();
    let msToAdd = 0;

    switch (intervalType) {
      case '2m':
        msToAdd = 2 * 60 * 1000; // 2 minutes
        break;
      case '1d':
        msToAdd = 24 * 60 * 60 * 1000; // 1 day
        break;
      case '5d':
        msToAdd = 5 * 24 * 60 * 60 * 1000; // 5 days
        break;
      case '20d':
        msToAdd = 20 * 24 * 60 * 60 * 1000; // 20 days
        break;
    }

    const updated = cards.map(card => {
      if (card.id === id) {
        return {
          ...card,
          lastReviewedAt: now,
          nextReviewAt: now + msToAdd,
          intervalType: intervalType,
          streak: (card.streak || 0) + 1
        };
      }
      return card;
    });

    saveCards(updated);
  };

  const countDueCards = cards.filter(card => card.nextReviewAt <= Date.now()).length;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between selection:bg-indigo-100 font-sans text-slate-900">
      
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 11.37 9.19 15.183 5 18.092" />
              </svg>
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-800">LingoFlow</span>
              <p className="text-[10px] text-slate-400 font-semibold tracking-wide uppercase hidden sm:block">Inglês Inteligente</p>
            </div>
          </div>

          {/* Tab Navigation */}
          <nav className="flex gap-6 md:gap-8 h-16">
            <button
              id="tab-treino-btn"
              type="button"
              onClick={() => setActiveTab('treino')}
              className={`h-16 px-2 flex items-center gap-2 font-semibold transition-all cursor-pointer border-b-2 text-sm ${
                activeTab === 'treino'
                  ? 'text-indigo-600 border-indigo-600 font-bold'
                  : 'text-slate-500 border-transparent hover:text-slate-700 font-medium'
              }`}
            >
              Treino
              {countDueCards > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-100 text-indigo-700">
                  {countDueCards}
                </span>
              )}
            </button>

            <button
              id="tab-config-btn"
              type="button"
              onClick={() => setActiveTab('configuracao')}
              className={`h-16 px-2 flex items-center gap-2 font-semibold transition-all cursor-pointer border-b-2 text-sm ${
                activeTab === 'configuracao'
                  ? 'text-indigo-600 border-indigo-600 font-bold'
                  : 'text-slate-500 border-transparent hover:text-slate-700 font-medium'
              }`}
            >
              Configuração
            </button>
          </nav>

          {/* Profile & Score Panel */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Profile Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                id="profile-menu-button"
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-250 bg-slate-50/50 hover:bg-slate-50 hover:border-indigo-300 transition-all cursor-pointer text-slate-700 text-xs font-semibold"
                aria-label="Selecionar perfil de acesso"
              >
                <div className="w-5 h-5 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                  <User className="w-3.5 h-3.5" />
                </div>
                <span className="max-w-[75px] sm:max-w-[120px] truncate">
                  {profiles.find(p => p.id === activeProfileId)?.name || 'Carregando...'}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform text-slate-450 shrink-0 ${isProfileMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isProfileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-[0_12px_30px_rgba(0,0,0,0.12)] z-50 p-4 space-y-3 animate-fade-in text-left">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Estudante Ativo
                  </div>
                  
                  {/* Profiles List */}
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {profiles.map(profile => (
                      <div
                        key={profile.id}
                        role="button"
                        onClick={() => selectProfile(profile.id)}
                        className={`flex items-center justify-between p-2 rounded-xl border transition-all cursor-pointer ${
                          profile.id === activeProfileId
                            ? 'bg-indigo-50/30 border-indigo-200 text-indigo-700 font-bold'
                            : 'bg-white border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${profile.id === activeProfileId ? 'bg-indigo-600 animate-pulse' : 'bg-slate-350'}`}></div>
                          <span className="text-xs truncate max-w-[150px]">{profile.name}</span>
                        </div>
                        {profiles.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => handleDeleteProfile(profile.id, e)}
                            className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-slate-100 transition-all cursor-pointer shrink-0"
                            title="Apagar este perfil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Add Profile Input Form */}
                  <form onSubmit={handleCreateProfile} className="pt-3 border-t border-slate-150 space-y-2">
                    <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 block">
                      Cadastrar Novo Perfil
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Nome do Estudante"
                        value={newProfileName}
                        onChange={(e) => setNewProfileName(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-800 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50 placeholder-slate-400 focus:bg-white"
                        maxLength={24}
                        required
                      />
                      <button
                        type="submit"
                        className="p-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center justify-center transition-colors cursor-pointer text-xs font-bold"
                        title="Criar Perfil de Estudante"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* SRS Active widget */}
            <div className="hidden sm:flex items-center gap-2 border-l border-slate-200 pl-3 md:pl-4 text-slate-400">
              <div className="text-right">
                <div className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Lingo Cards</div>
                <div className="text-xs font-bold text-slate-700 leading-none mt-0.5">{cards.length} Ativos</div>
              </div>
              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-150 flex items-center justify-center text-slate-600 font-mono text-xs font-bold">
                {countDueCards}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow max-w-5xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col justify-center">
        {activeTab === 'treino' ? (
          <ReviewTab cards={cards} onReviewCard={handleReviewCard} onAddCard={handleAddCard} />
        ) : (
          <ConfigTab
            cards={cards}
            onAddCard={handleAddCard}
            onDeleteCard={handleDeleteCard}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </main>

      {/* Modern, Aesthetic Footer */}
      <footer className="h-14 border-t border-slate-200 flex items-center justify-between px-4 md:px-8 text-slate-400 text-xs bg-white shrink-0">
        <div className="flex items-center gap-2">
          <span>Configurações do SRS:</span>
          <span className="bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded font-medium">Repetição Espaçada de {cards.length} cards</span>
        </div>
        <div className="text-slate-400 font-mono text-[10px]">
          LingoFlow &copy; {new Date().getFullYear()}
        </div>
      </footer>
    </div>
  );
}
