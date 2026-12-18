import React, { useState, useEffect } from 'react';
import { 
  Sparkles, FolderKanban, Brain, Settings, Plus, CheckCircle2, 
  Clock, Play, Eye, Download, FileText, Send, Key, RefreshCw, 
  AlertCircle, Check, Trash2, Edit3, Shield, Award, UserCheck, 
  Cpu, HelpCircle, ExternalLink, HardDrive, MessageSquare
} from 'lucide-react';

interface RequestItem {
  id: string;
  serialNumber: string;
  owner: string;
  title: string;
  goal: string;
  targetUsers: string;
  features: string[];
  designNotes: string;
  status: 'registered' | 'executing' | 'testing' | 'final_testing' | 'delivered';
  createdAt: string;
  generatedCode?: string;
  executionError?: string;
  previewVerified?: boolean;
  conversationHistory: { role: 'user' | 'model'; content: string }[];
  checklist: { id: string; label: string; checked: boolean }[];
  editLessons: string[];
}

interface MemoryLesson {
  id: string;
  timestamp: string;
  context: string;
  lesson: string;
}

export default function App() {
  const [currentView, setCurrentView] = useState<'home' | 'reception_chat' | 'pipeline' | 'requests' | 'memory' | 'settings'>('home');
  
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  
  const [apiKey, setApiKey] = useState<string>('');
  const [showApiKeyModal, setShowApiKeyModal] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<{ success?: boolean; message?: string; loading?: boolean } | null>(null);

  // Reception Chat State
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'model'; content: string }[]>([
    { 
      role: 'model', 
      content: 'أهلاً بك في مصنع العقول — المبرمج الذكي. أنا الأستاذ عطية الهلباوي. أخبرني باللهجة التي تحبها: ما هو البرنامج الذي تود منا تصميمه وبناؤه لك اليوم؟' 
    }
  ]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [readyToRegister, setReadyToRegister] = useState<boolean>(false);

  // Memory Lessons State
  const [memories, setMemories] = useState<MemoryLesson[]>([]);

  // Load from localStorage on mount
  useEffect(() => {
    const savedKey = localStorage.getItem('gemini_api_key');
    if (savedKey) setApiKey(savedKey);

    const savedRequests = localStorage.getItem('mind_factory_requests');
    if (savedRequests) {
      try { setRequests(JSON.parse(savedRequests)); } catch (e) { console.error(e); }
    }

    const savedMemories = localStorage.getItem('mind_factory_memories');
    if (savedMemories) {
      try { setMemories(JSON.parse(savedMemories)); } catch (e) { console.error(e); }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('mind_factory_requests', JSON.stringify(requests));
  }, [requests]);

  useEffect(() => {
    localStorage.setItem('mind_factory_memories', JSON.stringify(memories));
  }, [memories]);

  const handleSaveApiKey = (keyToSave: string) => {
    setApiKey(keyToSave);
    localStorage.setItem('gemini_api_key', keyToSave);
    setShowApiKeyModal(false);
  };

  const handleTestApiKey = async () => {
    setTestResult({ loading: true });
    try {
      const res = await fetch('/api/test-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey })
      });
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (err) {
        throw new Error(`استجابة غير صالحة من الخادم (${res.status}): ${text.slice(0, 100) || res.statusText}`);
      }
      if (data.success) {
        setTestResult({ success: true, message: 'تم الاتصال بنجاح! المفتاح يعمل بكفاءة مع نموذج gemini-flash-latest.' });
      } else {
        setTestResult({ success: false, message: data.error || 'فشل التحقق من المفتاح.' });
      }
    } catch (e: any) {
      setTestResult({ success: false, message: e.message || 'خطأ في الاتصال بالخادم.' });
    }
  };

  // Handle Reception message send
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputMessage.trim() || isGenerating) return;

    const userText = inputMessage.trim();
    setInputMessage('');
    const newMessages = [...chatMessages, { role: 'user' as const, content: userText }];
    setChatMessages(newMessages);
    setIsGenerating(true);

    try {
      if (apiKey) {
        const payload = {
          apiKey,
          prompt: userText,
          messages: newMessages.slice(-12),
          systemInstruction: `أنت الأستاذ عطية الهلباوي و"عبقرينو" المبرمج الذكي. دورك استقبال طلب العميل لبرنامجه، وطرح أسئلة متتابعة حول: اسم البرنامج، هدفه، من سيستعمله، أهم وظائفه، وشكله وألوانه. عندما تكمل التفاصيل، اطلب من العميل تأكيد الطلب. لا تضع أي أكواد برمجية هنا، الشات مخصص للاستقبال والأسئلة والملخص فقط.`
        };

        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const text = await res.text();
        let data;
        try {
          data = JSON.parse(text);
        } catch (err) {
          throw new Error(`استجابة غير صالحة من الخادم (${res.status}): ${text.slice(0, 100) || res.statusText}`);
        }

        if (data.success) {
          const modelReply = data.text;
          setChatMessages([...newMessages, { role: 'model', content: modelReply }]);
          if (newMessages.length >= 3 || modelReply.includes('ملخص') || modelReply.includes('تأكيد') || userText.includes('نعم') || userText.includes('موافق')) {
            setReadyToRegister(true);
          }
        } else {
          setChatMessages([...newMessages, { role: 'model', content: `عذراً: ${data.error}. يمكنك حفظ مفتاحك في إعدادات المنصة.` }]);
        }
      } else {
        // Fallback reception simulation when no key is entered
        setTimeout(() => {
          let reply = '';
          const count = newMessages.length;
          if (count <= 3) {
            reply = `رائع! فهمت رغبتك في هذا البرنامج. هل يمكنك توضيح الوظائف والأزرار الأساسية التي تريدها فيه؟`;
          } else {
            reply = `ممتاز جداً! لقد تكونت لدي المواصفات الكاملة للبرنامج بناءً على حديثك. يمكنك الآن الضغط على الزر أدناه "اعتماد وتسجيل الطلب في خط الإنتاج" لنقله فورا للمصنع!`;
            setReadyToRegister(true);
          }
          setChatMessages([...newMessages, { role: 'model', content: reply }]);
        }, 600);
      }
    } catch (err: any) {
      setChatMessages([...newMessages, { role: 'model', content: 'حدث خطأ في الاتصال، يرجى المحاولة لاحقاً.' }]);
    } finally {
      setIsGenerating(false);
    }
  };

  // Helper to extract a smart title from user messages
  const extractTitleAndGoal = (messages: { role: string; content: string }[]) => {
    let title = 'تطبيق ذكي مخصص';
    let goal = 'تلبية الاحتياجات التشغيلية للعميل بكفاءة';
    
    for (const m of messages) {
      if (m.role === 'user') {
        const text = m.content || '';
        if (text.includes('حاسبة') || text.includes('آلة حاسبة')) {
          title = 'الحاسبة الذهبية الذكية';
          goal = 'إجراء العمليات الحسابية المتقدمة بواجهة ملكية';
        } else if (text.includes('مخزن') || text.includes('مخازن')) {
          title = 'نظام إدارة المخازن الملكي';
          goal = 'إدارة الأصناف والوارد والصادر بدقة';
        } else if (text.includes('عملاء') || text.includes('موكلين')) {
          title = 'منصة إدارة الموكلين';
          goal = 'متابعة شؤون الموكلين والملفات القانونية';
        } else if (text.length > 5 && text.length < 40) {
          title = text.trim();
        }
      }
    }
    return { title, goal };
  };

  // Register Request from Reception
  const handleApproveAndRegister = () => {
    const serialNumber = `REQ-2026-${Math.floor(100 + Math.random() * 900)}`;
    const extracted = extractTitleAndGoal(chatMessages);

    const newReq: RequestItem = {
      id: Date.now().toString(),
      serialNumber,
      owner: 'الأستاذ عطية الهلباوي',
      title: extracted.title,
      goal: extracted.goal,
      targetUsers: 'المستخدمون المستهدفون بحسب الوصف',
      features: ['واجهة عربية RTL فائقة السرعة', 'تصميم ملكي فاخر', 'تخزين بيانات محلي'],
      designNotes: 'طابع ملكي بني وذهبي (#2B1914 و #D4AF37)',
      status: 'registered',
      createdAt: new Date().toLocaleDateString('ar-EG'),
      conversationHistory: chatMessages,
      checklist: [
        { id: 'chk1', label: 'الوصف مطابق لطلب العميل تماماً', checked: false },
        { id: 'chk2', label: 'جميع الأزرار والوظائف تعمل بلا أخطاء', checked: false },
        { id: 'chk3', label: 'التصميم متناسق وخالي من العيوب', checked: false },
        { id: 'chk4', label: 'جاهز للتسليم والتشغيل المباشر', checked: false }
      ],
      editLessons: memories.map(m => m.lesson)
    };

    setRequests([newReq, ...requests]);
    setActiveRequestId(newReq.id);
    setCurrentView('pipeline');
    setReadyToRegister(false);
  };

  // Execute Request (Stage 3 -> 4) using gemini-flash-latest with FULL specs
  const handleExecuteRequest = async (reqId: string) => {
    const target = requests.find(r => r.id === reqId);
    if (!target) return;

    setRequests(prev => prev.map(r => r.id === reqId ? { ...r, status: 'executing', executionError: undefined } : r));

    try {
      if (!apiKey) {
        throw new Error('مطلوب إدخال مفتاح Gemini API الخاص بك (BYOK) في إعدادات المنصة لتنفيذ التوليد البرمجي عبر نموذج gemini-flash-latest.');
      }

      const isCalculator = target.title.includes('حاسبة') || target.goal.includes('حاسبة');

      const prompt = `أنت المبرمج الذكي الملكي "عبقرينو" بإشراف الأستاذ عطية الهلباوي. قم بتوليد كود HTML كامل ومتكامل بملف واحد (يحتوي على Tailwind CSS عبر CDN، وخطوط Cairo، وتصميم ملكي فاخر باللونين البني الفاخر #2B1914 والذهبي #D4AF37، وواجهة عربية RTL تفاعلية بالكامل) لتطبيق يحمل العنوان: "${target.title}" والهدف: "${target.goal}" والمواصفات: ${JSON.stringify(target.features)}. 

      ⚠️ تعليمات برمجية حرجة للغاية لضمان استجابة الأزرار وعدم توقف السكربت:
      1. جميع أزرار الواجهة يجب أن تمتلك معرّفات (IDs) وترتبط بدوال JavaScript تعمل بنسبة 100% وبدون أي أخطاء في النطاق (Scope) أو استثناءات.
      2. عرّف جميع دوال النقر (مثل appendValue, clearDisplay, calculate) على النطاق العام (window) أو قم بربطها باستخدام addEventListener داخل وسم <script> صحيح ونظيف في نهاية المستند.
      ${isCalculator ? '3. نظراً لأن الطلب هو "حاسبة"، يجب أن تعمل أزرار الأرقام (0-9) والعمليات (+, -, *, /) وزر النتيجة (=) وزر الحذف (C) بكفاءة تامة بحيث إذا ضغط المستخدم 7 ثم + ثم 8 ثم = تظهر النتيجة 15 فوراً على شاشة الحاسبة.' : ''}

      يجب أن يكون التطبيق قابلاً للتشغيل الفوري وبدون أي أخطاء أو أكواد ناقصة، واجعل الكود يبدأ بـ <!DOCTYPE html> وينتهي بـ </html> ولا تضع أي نص خارج الكود البرمجي.`;

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey, prompt, maxOutputTokens: 8192 })
      });
      const text = await res.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (err) {
        throw new Error(`استجابة غير صالحة من الخادم (${res.status}): ${text.slice(0, 100) || res.statusText}`);
      }

      if (data.success && data.text) {
        const cleanCode = data.text.replace(/```html/g, '').replace(/```/g, '').trim();
        setRequests(prev => prev.map(r => r.id === reqId ? { 
          ...r, 
          status: 'testing', 
          generatedCode: cleanCode,
          executionError: undefined
        } : r));
      } else {
        throw new Error(data.error || 'فشل التوليد عبر نموذج gemini-flash-latest.');
      }

    } catch (e: any) {
      console.error('Execution error:', e);
      setRequests(prev => prev.map(r => r.id === reqId ? { 
        ...r, 
        status: 'registered', // Keep stage uncompleted
        executionError: e.message || 'حدث خطأ أثناء التوليد' 
      } : r));
    }
  };

  const toggleChecklist = (reqId: string, chkId: string) => {
    setRequests(prev => prev.map(r => {
      if (r.id !== reqId) return r;
      if (!r.previewVerified) {
        alert('ممنوع الانتقال لرف التسليم أو تأشير الفحص ما لم يتم اختبار المعاينة الحية والتأكد من عمل الأزرار بنجاح أولاً!');
        return r;
      }
      const updatedChecklist = r.checklist.map(c => c.id === chkId ? { ...c, checked: !c.checked } : c);
      const allChecked = updatedChecklist.every(c => c.checked);
      return {
        ...r,
        checklist: updatedChecklist,
        status: allChecked ? 'delivered' : r.status
      };
    }));
  };

  const activeRequest = requests.find(r => r.id === activeRequestId) || requests[0];

  return (
    <div className="min-h-screen bg-[#1a0e0b] text-[#F5E5BD] font-cairo flex flex-col selection:bg-[#D4AF37]/30 selection:text-[#E7C779]">
      
      {/* Top Royal Header */}
      <header className="sticky top-0 z-50 bg-[#2B1914]/95 backdrop-blur border-b border-[#D4AF37]/30 shadow-xl px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentView('home')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4AF37] to-[#8c701e] flex items-center justify-center text-[#2B1914] font-bold text-lg shadow-md border border-[#E7C779]">
              ⚖️
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold font-amiri text-[#F5E5BD] leading-tight">
                الأستاذ عطية الهلباوي
              </h1>
              <p className="text-[10px] sm:text-xs text-[#D4AF37]">
                مصنع العقول — المبرمج الذكي (gemini-flash-latest)
              </p>
            </div>
          </div>

          {/* Navigation Buttons */}
          <nav className="hidden lg:flex items-center gap-1.5">
            <button 
              onClick={() => setCurrentView('home')} 
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${currentView === 'home' ? 'bg-[#D4AF37] text-[#2B1914]' : 'text-[#F5E5BD] hover:bg-[#3A241B]'}`}
            >
              الرئيسية
            </button>
            <button 
              onClick={() => setCurrentView('reception_chat')} 
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${currentView === 'reception_chat' ? 'bg-[#D4AF37] text-[#2B1914]' : 'text-[#F5E5BD] hover:bg-[#3A241B]'}`}
            >
              💬 شات الاستقبال
            </button>
            <button 
              onClick={() => setCurrentView('pipeline')} 
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${currentView === 'pipeline' ? 'bg-[#D4AF37] text-[#2B1914]' : 'text-[#F5E5BD] hover:bg-[#3A241B]'}`}
            >
              🏭 خط الإنتاج والمصنع
            </button>
            <button 
              onClick={() => setCurrentView('requests')} 
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${currentView === 'requests' ? 'bg-[#D4AF37] text-[#2B1914]' : 'text-[#F5E5BD] hover:bg-[#3A241B]'}`}
            >
              📂 مشاريعي ({requests.length})
            </button>
            <button 
              onClick={() => setCurrentView('memory')} 
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${currentView === 'memory' ? 'bg-[#D4AF37] text-[#2B1914]' : 'text-[#F5E5BD] hover:bg-[#3A241B]'}`}
            >
              🧠 الذاكرة
            </button>
          </nav>

          {/* Quick Action: API Key BYOK button */}
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowApiKeyModal(true)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${apiKey ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40' : 'bg-[#3A241B] text-[#D4AF37] border-[#D4AF37]/50 animate-pulse'}`}
            >
              <Key className="w-3.5 h-3.5" />
              <span>{apiKey ? 'مفتاح API مفعل' : 'إدخال مفتاح Gemini'}</span>
            </button>

            <button 
              onClick={() => setCurrentView('settings')}
              className="p-2 rounded-xl bg-[#3A241B] text-[#D4AF37] hover:bg-[#2B1914] border border-[#D4AF37]/30"
              title="الإعدادات"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>

        </div>
      </header>

      {/* Mobile Subheader Navigation */}
      <div className="lg:hidden bg-[#24140f] border-b border-[#D4AF37]/20 px-4 py-2 flex items-center justify-around text-xs overflow-x-auto no-print">
        <button onClick={() => setCurrentView('home')} className={`px-2 py-1 ${currentView === 'home' ? 'text-[#D4AF37] font-bold border-b-2 border-[#D4AF37]' : 'text-[#F5E5BD]/70'}`}>الرئيسية</button>
        <button onClick={() => setCurrentView('reception_chat')} className={`px-2 py-1 ${currentView === 'reception_chat' ? 'text-[#D4AF37] font-bold border-b-2 border-[#D4AF37]' : 'text-[#F5E5BD]/70'}`}>الاستقبال</button>
        <button onClick={() => setCurrentView('pipeline')} className={`px-2 py-1 ${currentView === 'pipeline' ? 'text-[#D4AF37] font-bold border-b-2 border-[#D4AF37]' : 'text-[#F5E5BD]/70'}`}>المصنع</button>
        <button onClick={() => setCurrentView('requests')} className={`px-2 py-1 ${currentView === 'requests' ? 'text-[#D4AF37] font-bold border-b-2 border-[#D4AF37]' : 'text-[#F5E5BD]/70'}`}>مشاريعي</button>
        <button onClick={() => setCurrentView('memory')} className={`px-2 py-1 ${currentView === 'memory' ? 'text-[#D4AF37] font-bold border-b-2 border-[#D4AF37]' : 'text-[#F5E5BD]/70'}`}>الذاكرة</button>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 pb-24">

        {/* 1. HOME VIEW */}
        {currentView === 'home' && (
          <div className="space-y-8">
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#2B1914] via-[#3A241B] to-[#24140f] border-2 border-[#D4AF37]/50 p-6 sm:p-10 shadow-2xl">
              <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(#D4AF37_1px,transparent_1px)] [background-size:16px_16px]"></div>
              
              <div className="relative z-10 max-w-3xl space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#E7C779] text-xs font-bold">
                  <Award className="w-4 h-4 text-[#D4AF37]" />
                  <span>إشراف الأستاذ عطية الهلباوي — محرك gemini-flash-latest</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-bold font-amiri text-[#F5E5BD] leading-tight">
                  مصنع العقول — المبرمج الذكي
                </h1>

                <p className="text-sm sm:text-base text-[#F5E5BD]/90 leading-relaxed font-cairo">
                  المنصة الملكية لتوليد البرمجيات المتكاملة بذكاء اصطناعي فائق السرعة والدقة. صف برنامجك في شات الاستقبال، واعتمد الطلب ليدخل خط الإنتاج والمصنع فوراً.
                </p>

                <div className="flex flex-wrap gap-3 pt-4">
                  <button 
                    onClick={() => setCurrentView('reception_chat')}
                    className="px-6 py-3 bg-gradient-to-r from-[#D4AF37] to-[#8c701e] text-[#2B1914] font-bold rounded-2xl shadow-xl hover:brightness-110 transition flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-5 h-5" />
                    <span>ابدأ شات الاستقبال (وصف برنامجك)</span>
                  </button>

                  <button 
                    onClick={() => setCurrentView('requests')}
                    className="px-6 py-3 bg-[#3A241B] text-[#F5E5BD] border border-[#D4AF37]/40 font-bold rounded-2xl shadow-lg hover:bg-[#2B1914] transition flex items-center gap-2 cursor-pointer"
                  >
                    <FolderKanban className="w-5 h-5 text-[#D4AF37]" />
                    <span>مشاريعي والطلبات ({requests.length})</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div 
                onClick={() => setCurrentView('reception_chat')}
                className="bg-[#24140f] border border-[#D4AF37]/30 rounded-2xl p-5 hover:border-[#D4AF37] transition cursor-pointer space-y-3 group"
              >
                <div className="w-12 h-12 rounded-xl bg-[#D4AF37]/20 text-[#D4AF37] flex items-center justify-center text-xl group-hover:scale-110 transition">
                  💬
                </div>
                <h3 className="font-bold text-[#F5E5BD] text-base">1. شات الاستقبال</h3>
                <p className="text-xs text-[#F5E5BD]/70 leading-relaxed">
                  استقبال وصف البرنامج، طرح الأسئلة، واعتماد الطلب ليدخل المصنع مباشرة.
                </p>
              </div>

              <div 
                onClick={() => setCurrentView('pipeline')}
                className="bg-[#24140f] border border-[#D4AF37]/30 rounded-2xl p-5 hover:border-[#D4AF37] transition cursor-pointer space-y-3 group"
              >
                <div className="w-12 h-12 rounded-xl bg-[#D4AF37]/20 text-[#D4AF37] flex items-center justify-center text-xl group-hover:scale-110 transition">
                  🏭
                </div>
                <h3 className="font-bold text-[#F5E5BD] text-base">2. التنفيذ والمعاينة</h3>
                <p className="text-xs text-[#F5E5BD]/70 leading-relaxed">
                  توليد الكود عبر gemini-flash-latest، المعاينة الحية، وقائمة الفحص النهائي.
                </p>
              </div>

              <div 
                onClick={() => setCurrentView('requests')}
                className="bg-[#24140f] border border-[#D4AF37]/30 rounded-2xl p-5 hover:border-[#D4AF37] transition cursor-pointer space-y-3 group"
              >
                <div className="w-12 h-12 rounded-xl bg-[#D4AF37]/20 text-[#D4AF37] flex items-center justify-center text-xl group-hover:scale-110 transition">
                  📂
                </div>
                <h3 className="font-bold text-[#F5E5BD] text-base">3. رف التسليم ومشاريعي</h3>
                <p className="text-xs text-[#F5E5BD]/70 leading-relaxed">
                  متابعة الطلبات، تنزيل الملفات، وإدارة الذاكرة الملكية للدروس.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 2. RECEPTION CHAT VIEW */}
        {currentView === 'reception_chat' && (
          <div className="bg-[#24140f] border border-[#D4AF37]/30 rounded-3xl overflow-hidden shadow-xl flex flex-col h-[75vh]">
            <div className="bg-[#2B1914] px-6 py-4 border-b border-[#D4AF37]/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#D4AF37] text-[#2B1914] flex items-center justify-center font-bold">
                  💬
                </div>
                <div>
                  <h2 className="font-bold text-base text-[#F5E5BD]">شات استقبال الطلب مع الأستاذ عطية الهلباوي</h2>
                  <p className="text-xs text-[#D4AF37]">اشرح فكرتك (مثل: آلة حاسبة ذهبية، نظام مخازن، إلخ) وسيتم تجميع المواصفات هنا.</p>
                </div>
              </div>
              <span className="text-xs px-3 py-1 rounded bg-[#3A241B] text-[#E7C779] border border-[#D4AF37]/40 font-mono">
                {apiKey ? 'نموذج: gemini-flash-latest' : 'بدون مفتاح API'}
              </span>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {chatMessages.map((msg, index) => (
                <div key={index} className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}>
                  <div className={`max-w-[85%] sm:max-w-[70%] p-4 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-[#3A241B] text-[#F5E5BD] border border-[#D4AF37]/30 rounded-tr-none' 
                      : 'bg-[#2B1914] text-[#F5E5BD] border border-[#D4AF37]/60 shadow-md rounded-tl-none'
                  }`}>
                    <div className="text-[10px] text-[#D4AF37] mb-1 font-bold">
                      {msg.role === 'user' ? 'حضرة العميل' : 'الأستاذ عطية الهلباوي'}
                    </div>
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>
                </div>
              ))}
              {isGenerating && (
                <div className="flex justify-end">
                  <div className="bg-[#2B1914] text-[#D4AF37] p-4 rounded-2xl text-xs border border-[#D4AF37]/40 animate-pulse flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>الأستاذ عطية الهلباوي وعبقرينو يكتبان الرد عبر gemini-flash-latest...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Clear Button to Approve & Register Request in Production Line */}
            <div className="bg-[#2B1914] px-6 py-4 border-t border-[#D4AF37]/40 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-[#E7C779] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                <span>بعد الانتهاء من وصف برنامجك وتحديد مواصفاته، اضغط هنا لاعتماده فوراً في المصنع:</span>
              </div>
              <button 
                onClick={handleApproveAndRegister}
                className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-[#D4AF37] to-[#8c701e] text-[#2B1914] font-bold rounded-xl text-xs hover:brightness-110 transition flex items-center justify-center gap-2 shadow-xl cursor-pointer animate-pulse"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>اعتماد وتسجيل الطلب في خط الإنتاج</span>
              </button>
            </div>

            {/* Chat Input */}
            <form onSubmit={handleSendMessage} className="p-4 bg-[#24140f] border-t border-[#D4AF37]/30 flex gap-2">
              <input 
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="اكتب وصف برنامجك أو ردك هنا (مثلاً: أريد آلة حاسبة ذهبية متقدمة)..."
                className="flex-1 px-4 py-3 bg-[#1a0e0b] border border-[#D4AF37]/40 rounded-xl text-sm text-[#F5E5BD] focus:outline-none focus:border-[#D4AF37] placeholder-[#F5E5BD]/40"
              />
              <button 
                type="submit"
                disabled={isGenerating || !inputMessage.trim()}
                className="px-6 py-3 bg-[#D4AF37] text-[#2B1914] font-bold rounded-xl hover:bg-[#E7C779] transition disabled:opacity-50 flex items-center gap-2 cursor-pointer shadow"
              >
                <span>إرسال</span>
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* 3. PIPELINE VIEW (مصنع العقول - خط الإنتاج) */}
        {currentView === 'pipeline' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#24140f] border border-[#D4AF37]/30 p-6 rounded-3xl shadow-xl">
              <div>
                <h2 className="text-xl font-bold font-amiri text-[#F5E5BD] flex items-center gap-2">
                  <span>🏭 مصنع العقول — خط الإنتاج والتنفيذ</span>
                  <span className="text-xs px-2.5 py-0.5 rounded bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 font-mono">
                    {activeRequest ? activeRequest.serialNumber : 'لا يوجد طلب نشط'}
                  </span>
                </h2>
                <p className="text-xs text-[#F5E5BD]/70 mt-1">
                  إشراف الأستاذ عطية الهلباوي | توليد الكود عبر نموذج gemini-flash-latest.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setCurrentView('reception_chat')}
                  className="px-4 py-2 bg-[#D4AF37] text-[#2B1914] font-bold rounded-xl text-xs hover:bg-[#E7C779] transition"
                >
                  + شات استقبال جديد
                </button>
                <button 
                  onClick={() => setCurrentView('requests')}
                  className="px-4 py-2 bg-[#3A241B] text-[#F5E5BD] border border-[#D4AF37]/40 font-bold rounded-xl text-xs hover:bg-[#2B1914] transition"
                >
                  مشاريعي ({requests.length})
                </button>
              </div>
            </div>

            {requests.length === 0 ? (
              <div className="bg-[#24140f] border border-[#D4AF37]/30 rounded-3xl p-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#D4AF37]/20 text-[#D4AF37] flex items-center justify-center text-3xl mx-auto">
                  💡
                </div>
                <h3 className="text-lg font-bold text-[#F5E5BD]">لا توجد طلبات مسجلة في خط الإنتاج حالياً</h3>
                <p className="text-xs text-[#F5E5BD]/70 max-w-md mx-auto">
                  قم بزيارة شات الاستقبال لوصف برنامجك واعتماد طلبه ليظهر هنا فوراً.
                </p>
                <button 
                  onClick={() => setCurrentView('reception_chat')}
                  className="px-6 py-2.5 bg-[#D4AF37] text-[#2B1914] font-bold rounded-xl text-xs hover:bg-[#E7C779] transition inline-flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>الانتقال لشات الاستقبال</span>
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {activeRequest && (
                  <div className="bg-[#24140f] border border-[#D4AF37]/40 rounded-3xl p-6 shadow-2xl space-y-6">
                    
                    {/* Header info */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-[#D4AF37]/20 pb-4">
                      <div>
                        <span className="text-xs px-2.5 py-1 rounded bg-[#3A241B] text-[#D4AF37] border border-[#D4AF37]/40 font-mono">
                          {activeRequest.serialNumber}
                        </span>
                        <h3 className="text-lg font-bold text-[#F5E5BD] mt-1">{activeRequest.title}</h3>
                        <p className="text-xs text-[#F5E5BD]/70">الهدف: {activeRequest.goal}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => handleExecuteRequest(activeRequest.id)}
                          className="px-5 py-2.5 bg-gradient-to-r from-[#D4AF37] to-[#8c701e] text-[#2B1914] font-bold rounded-xl text-xs shadow hover:brightness-110 transition flex items-center gap-2 cursor-pointer"
                        >
                          <Cpu className="w-4 h-4" />
                          <span>{activeRequest.generatedCode ? 'إعادة التنفيذ وتوليد الكود' : 'بدء التنفيذ والبرمجة الذكية'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Execution Error Banner (if any) */}
                    {activeRequest.executionError && (
                      <div className="p-4 rounded-2xl bg-rose-950/80 border border-rose-500 text-rose-200 text-xs flex items-center gap-3">
                        <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
                        <div>
                          <strong className="block font-bold mb-1">خطأ في عملية التنفيذ:</strong>
                          <span>{activeRequest.executionError}</span>
                        </div>
                      </div>
                    )}

                    {/* Stages Bar */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                      {[
                        { key: 'registered', label: '1. تسجيل الطلب' },
                        { key: 'executing', label: '2. التنفيذ' },
                        { key: 'testing', label: '3. التجربة' },
                        { key: 'final_testing', label: '4. تجربة نهائية' },
                        { key: 'delivered', label: '5. رف التسليم' }
                      ].map((st, i) => {
                        const stagesOrder = ['registered', 'executing', 'testing', 'final_testing', 'delivered'];
                        const currentIndex = stagesOrder.indexOf(activeRequest.status);
                        const isDone = currentIndex >= i;
                        const isCurrent = activeRequest.status === st.key;

                        return (
                          <div key={st.key} className={`p-3 rounded-2xl border text-xs font-bold transition ${
                            isCurrent 
                              ? 'bg-[#D4AF37] text-[#2B1914] border-[#E7C779] shadow-lg scale-105' 
                              : isDone 
                              ? 'bg-[#3A241B] text-[#E7C779] border-[#D4AF37]/50' 
                              : 'bg-[#1a0e0b] text-[#F5E5BD]/40 border-[#3A241B]'
                          }`}>
                            <div>{st.label}</div>
                            <div className="text-[10px] mt-1 opacity-80">{isDone ? '✓ منجز' : isCurrent ? '• جاري' : 'قيد الانتظار'}</div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Stage 3: Testing / Preview Iframe */}
                    {activeRequest.generatedCode && (
                      <div className="space-y-4 pt-4 border-t border-[#D4AF37]/20">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-[#D4AF37] text-sm flex items-center gap-2">
                            <Eye className="w-4 h-4" />
                            <span>المعاينة الحية للبرنامج المولد (Stage 3 & 4)</span>
                          </h4>
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => {
                                const newWindow = window.open('', '_blank');
                                if (newWindow) {
                                  newWindow.document.write(activeRequest.generatedCode || '');
                                  newWindow.document.close();
                                }
                              }}
                              className="px-3 py-1.5 bg-[#3A241B] text-[#D4AF37] border border-[#D4AF37]/40 rounded-lg text-xs hover:bg-[#2B1914]"
                            >
                              فتح في نافذة مستقلة ↗
                            </button>
                            <button 
                              onClick={() => {
                                const blob = new Blob([activeRequest.generatedCode || ''], { type: 'text/html;charset=utf-8' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `${activeRequest.serialNumber}.html`;
                                a.click();
                              }}
                              className="px-3 py-1.5 bg-[#D4AF37] text-[#2B1914] font-bold rounded-lg text-xs hover:bg-[#E7C779]"
                            >
                              تنزيل ملف البرنامج 📥
                            </button>
                          </div>
                        </div>

                        {/* Real-time Operation Verification Bar */}
                        <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-2xl bg-[#2B1914] border border-[#D4AF37]/40 gap-3">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-xl">🧪</span>
                            <div>
                              <strong className="block text-[#F5E5BD] font-bold">اختبار التشغيل الحقيقي (مثال: 7 + 8 = 15):</strong>
                              <span className="text-[#F5E5BD]/70">جرب الضغط على الأزرار داخل المعاينة الحية وتأكد من عمل الحاسبة قبل تأشير فحص التسليم.</span>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              setRequests(prev => prev.map(r => r.id === activeRequest.id ? { ...r, previewVerified: true } : r));
                            }}
                            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition shadow ${activeRequest.previewVerified ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' : 'bg-[#D4AF37] text-[#2B1914] hover:bg-[#E7C779]'}`}
                          >
                            {activeRequest.previewVerified ? '✅ تم تأكيد عمل المعاينة بنجاح (7+8=15)' : '✅ تأكيد نجاح تشغيل الأزرار'}
                          </button>
                        </div>

                        <div className="rounded-2xl overflow-hidden border-2 border-[#D4AF37]/40 bg-white h-[460px] shadow-inner">
                          <iframe 
                            srcDoc={activeRequest.generatedCode}
                            title="App Preview"
                            className="w-full h-full border-0"
                          />
                        </div>
                      </div>
                    )}

                    {/* Stage 4: Final Testing Checklist */}
                    <div className="bg-[#1a0e0b] border border-[#D4AF37]/30 rounded-2xl p-5 space-y-3">
                      <h4 className="font-bold text-[#D4AF37] text-sm flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>قائمة الفحص النهائي (لا ينتقل الطلب للتسليم إلا بعد تأشيرها كلها)</span>
                      </h4>
                      <div className="space-y-2">
                        {activeRequest.checklist.map(chk => (
                          <label key={chk.id} className="flex items-center gap-3 p-3 rounded-xl bg-[#2B1914] border border-[#D4AF37]/20 cursor-pointer hover:border-[#D4AF37]/50 transition">
                            <input 
                              type="checkbox"
                              checked={chk.checked}
                              onChange={() => toggleChecklist(activeRequest.id, chk.id)}
                              className="w-4 h-4 accent-[#D4AF37] rounded cursor-pointer"
                            />
                            <span className={`text-xs ${chk.checked ? 'text-[#D4AF37] line-through font-semibold' : 'text-[#F5E5BD]'}`}>
                              {chk.label}
                            </span>
                          </label>
                        ))}
                      </div>
                      {activeRequest.status === 'delivered' && (
                        <div className="p-4 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs text-center font-bold">
                          🎉 مبروك! اجتاز الطلب كافة اختبارات الجودة وتم وضعه على "رف التسليم" بنجاح.
                        </div>
                      )}
                    </div>

                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 4. REQUESTS DASHBOARD ("مشاريعي") */}
        {currentView === 'requests' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-[#24140f] border border-[#D4AF37]/30 p-6 rounded-3xl shadow-xl">
              <div>
                <h2 className="text-xl font-bold font-amiri text-[#F5E5BD]">📂 لوحة مشاريعي والطلبات المسجلة</h2>
                <p className="text-xs text-[#F5E5BD]/70 mt-1">عرض الطلبات المعتمدة من شات الاستقبال وحالتها البرمجية.</p>
              </div>
              <button 
                onClick={() => setCurrentView('reception_chat')}
                className="px-4 py-2 bg-[#D4AF37] text-[#2B1914] font-bold rounded-xl text-xs hover:bg-[#E7C779]"
              >
                + طلب جديد من الاستقبال
              </button>
            </div>

            {requests.length === 0 ? (
              <div className="bg-[#24140f] border border-[#D4AF37]/30 rounded-3xl p-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-[#D4AF37]/20 text-[#D4AF37] flex items-center justify-center text-3xl mx-auto">
                  📂
                </div>
                <h3 className="text-lg font-bold text-[#F5E5BD]">لا توجد طلبات مسجلة في "مشاريعي" حالياً</h3>
                <p className="text-xs text-[#F5E5BD]/70 max-w-md mx-auto">
                  ابدأ بشات الاستقبال واضغط زر "اعتماد وتسجيل الطلب في خط الإنتاج" ليظهر هنا فوراً.
                </p>
                <button 
                  onClick={() => setCurrentView('reception_chat')}
                  className="px-6 py-2.5 bg-[#D4AF37] text-[#2B1914] font-bold rounded-xl text-xs hover:bg-[#E7C779]"
                >
                  الانتقال لشات الاستقبال
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {requests.map(req => (
                  <div 
                    key={req.id}
                    onClick={() => {
                      setActiveRequestId(req.id);
                      setCurrentView('pipeline');
                    }}
                    className="bg-[#24140f] border border-[#D4AF37]/30 rounded-2xl p-5 hover:border-[#D4AF37] transition cursor-pointer space-y-4 shadow-lg flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs px-2.5 py-1 rounded bg-[#3A241B] text-[#D4AF37] border border-[#D4AF37]/40 font-mono">
                          {req.serialNumber}
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                          req.status === 'delivered' ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' :
                          req.status === 'testing' || req.status === 'final_testing' ? 'bg-[#D4AF37]/20 text-[#D4AF37]' :
                          'bg-[#3A241B] text-[#E7C779]'
                        }`}>
                          {req.status === 'delivered' ? 'جاهز على رف التسليم' :
                           req.status === 'testing' ? 'في المعاينة الحية' : 'مسجل في المصنع'}
                        </span>
                      </div>

                      <h3 className="font-bold text-base text-[#F5E5BD]">{req.title}</h3>
                      <p className="text-xs text-[#F5E5BD]/70 line-clamp-2">{req.goal}</p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#D4AF37]/20 text-[11px] text-[#F5E5BD]/60">
                      <span>التاريخ: {req.createdAt}</span>
                      <span className="text-[#D4AF37] font-bold">فتح الطلب في المصنع ←</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 5. MEMORY VIEW */}
        {currentView === 'memory' && (
          <div className="space-y-6">
            <div className="bg-[#24140f] border border-[#D4AF37]/30 p-6 rounded-3xl shadow-xl flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold font-amiri text-[#F5E5BD]">🧠 الذاكرة الملكية — الدروس والدروس المستفادة</h2>
                <p className="text-xs text-[#F5E5BD]/70 mt-1">سجل الملاحظات والدروس لضمان دقة التنفيذ في الطلبات القادمة.</p>
              </div>
              <button 
                onClick={() => {
                  const lessonText = prompt('أدخل الدرس المستفاد الجديد للمصنع:');
                  if (lessonText) {
                    setMemories([{ id: 'm_' + Date.now(), timestamp: new Date().toLocaleDateString('ar-EG'), context: 'ملاحظة يدوية', lesson: lessonText }, ...memories]);
                  }
                }}
                className="px-4 py-2 bg-[#D4AF37] text-[#2B1914] font-bold rounded-xl text-xs hover:bg-[#E7C779]"
              >
                + تسجيل درس جديد
              </button>
            </div>

            {memories.length === 0 ? (
              <div className="bg-[#24140f] border border-[#D4AF37]/30 rounded-3xl p-12 text-center text-xs text-[#F5E5BD]/70">
                لا توجد دروس مسجلة في الذاكرة حالياً.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {memories.map(mem => (
                  <div key={mem.id} className="bg-[#24140f] border border-[#D4AF37]/30 rounded-2xl p-5 space-y-3 shadow-lg">
                    <div className="flex items-center justify-between text-xs text-[#D4AF37]">
                      <span>السياق: {mem.context}</span>
                      <span className="font-mono">{mem.timestamp}</span>
                    </div>
                    <p className="text-sm text-[#F5E5BD] leading-relaxed">{mem.lesson}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 6. SETTINGS VIEW */}
        {currentView === 'settings' && (
          <div className="bg-[#24140f] border border-[#D4AF37]/30 rounded-3xl p-6 sm:p-8 max-w-2xl mx-auto space-y-6 shadow-2xl">
            <h2 className="text-xl font-bold font-amiri text-[#F5E5BD]">⚙️ إعدادات المنصة ومفتاح الذكاء الاصطناعي (BYOK)</h2>
            <p className="text-xs text-[#F5E5BD]/70 leading-relaxed">
              قم بإدخال مفتاح Gemini API الخاص بك لتشغيل نموذج <code className="text-[#D4AF37]">gemini-flash-latest</code> في الاستقبال والتنفيذ الفوري.
            </p>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-[#D4AF37]">مفتاح Gemini API (BYOK)</label>
              <div className="flex gap-2">
                <input 
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="أدخل مفتاح الـ API هنا (AIza...)"
                  className="flex-1 px-4 py-3 bg-[#1a0e0b] border border-[#D4AF37]/40 rounded-xl text-sm text-[#F5E5BD] focus:outline-none focus:border-[#D4AF37]"
                />
                <button 
                  onClick={() => handleSaveApiKey(apiKey)}
                  className="px-6 py-3 bg-[#D4AF37] text-[#2B1914] font-bold rounded-xl hover:bg-[#E7C779] transition text-xs shadow"
                >
                  حفظ
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#2B1914] border border-[#D4AF37]/30 space-y-3">
              <h3 className="font-bold text-xs text-[#D4AF37]">فحص اتصال السيرفر</h3>
              <button 
                onClick={handleTestApiKey}
                className="px-4 py-2 bg-[#3A241B] text-[#D4AF37] border border-[#D4AF37]/40 font-bold rounded-xl text-xs hover:bg-[#2B1914] transition"
              >
                اختبار الاتصال بـ gemini-flash-latest الآن
              </button>
              {testResult && (
                <div className={`p-3 rounded-xl text-xs ${testResult.success ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40' : testResult.loading ? 'bg-[#3A241B] text-[#D4AF37]' : 'bg-rose-950/80 text-rose-200 border border-rose-500'}`}>
                  {testResult.loading ? 'جاري الفحص الفوري...' : testResult.message}
                </div>
              )}
            </div>
          </div>
        )}

      </main>

      {/* API Key Modal */}
      {showApiKeyModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur flex items-center justify-center p-4">
          <div className="bg-[#24140f] border-2 border-[#D4AF37] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/20 text-[#D4AF37] flex items-center justify-center text-xl mx-auto">
                🔑
              </div>
              <h3 className="text-lg font-bold font-amiri text-[#F5E5BD]">إدخال مفتاح Gemini الخاص بك</h3>
              <p className="text-xs text-[#F5E5BD]/70">
                أدخل مفتاحك لتمكين نموذج gemini-flash-latest من توليد برمجياتك.
              </p>
            </div>

            <input 
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-4 py-3 bg-[#1a0e0b] border border-[#D4AF37]/40 rounded-xl text-sm text-[#F5E5BD] focus:outline-none focus:border-[#D4AF37]"
            />

            <div className="flex gap-3">
              <button 
                onClick={() => handleSaveApiKey(apiKey)}
                className="flex-1 py-3 bg-[#D4AF37] text-[#2B1914] font-bold rounded-xl text-xs hover:bg-[#E7C779] transition shadow"
              >
                حفظ وإغلاق
              </button>
              <button 
                onClick={() => setShowApiKeyModal(false)}
                className="px-4 py-3 bg-[#3A241B] text-[#F5E5BD] border border-[#D4AF37]/30 rounded-xl text-xs hover:bg-[#2B1914]"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="bg-[#2B1914] border-t border-[#D4AF37]/30 py-4 px-6 text-center text-xs text-[#F5E5BD]/70 no-print">
        <p>⚖️ مصنع العقول — المبرمج الذكي بإشراف الأستاذ عطية الهلباوي (gemini-flash-latest) © 2026</p>
      </footer>

    </div>
  );
}
