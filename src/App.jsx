import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Users,
  Calendar,
  Shield,
  Trash2,
  Heart,
  Plus,
  CheckCircle2,
  AlertTriangle,
  LogOut,
  UserPlus,
  Video,
  X,
} from 'lucide-react';

// 소속 속교회 목록 ('교역자' 포함)
const CELL_GROUPS = [
  { id: 'cell-1', name: '1교구' },
  { id: 'cell-2', name: '2교구' },
  { id: 'cell-3', name: '3교구' },
  { id: 'youth', name: '청년부' },
  { id: 'visitor', name: '출석 교인' },
  { id: 'pastor', name: '교역자' },
];

const SUPER_ADMIN_EMAIL = 'byonghoony@gmail.com';

const getTodayStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getOffsetDateStr = (daysOffset) => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

function App() {
  const todayStr = getTodayStr();

  // 로그인/회원가입 상태
  const [currentUser, setCurrentUser] = useState({
    uid: 'user-admin',
    name: '공요셉',
    email: SUPER_ADMIN_EMAIL,
    cellGroup: 'pastor',
  });
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
    cellGroup: 'cell-1',
  });

  // 내비게이션 탭 상태
  const [activeTab, setActiveTab] = useState('today');
  const [adminSubTab, setAdminSubTab] = useState('videos'); // 'videos' | 'members' | 'admins'

  // 데이터 상태 (샘플 초기 데이터)
  const [members, setMembers] = useState([
    {
      uid: 'user-admin',
      name: '공요셉',
      email: SUPER_ADMIN_EMAIL,
      cellGroup: 'pastor',
    },
    {
      uid: 'user-1',
      name: '김은혜',
      email: 'grace@example.com',
      cellGroup: 'cell-1',
    },
    {
      uid: 'user-2',
      name: '박소망',
      email: 'hope@example.com',
      cellGroup: 'youth',
    },
  ]);

  const [adminEmails, setAdminEmails] = useState([
    SUPER_ADMIN_EMAIL,
    'grace@example.com',
  ]);
  const [newAdminEmail, setNewAdminEmail] = useState('');

  const [devotions, setDevotions] = useState([
    {
      id: 'dev-1',
      date: todayStr,
      title: '오늘의 말씀 묵상: 나를 돌아보는 은혜',
      scripture: '시편 139:23-24',
      videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    },
  ]);
  const [newDevotion, setNewDevotion] = useState({
    date: todayStr,
    title: '',
    scripture: '',
    videoUrl: '',
  });

  const [meditations, setMeditations] = useState([
    {
      id: 'med-1',
      userId: 'user-1',
      authorName: '김은혜',
      cellGroup: 'cell-1',
      date: todayStr,
      content: '오늘 말씀을 통해 제 마음의 동기를 다시 돌아보게 되었습니다.',
      isPublic: true,
      likes: 2,
    },
  ]);

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [meditationInput, setMeditationInput] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [cellFilter, setCellFilter] = useState('all');

  // 모달 & 토스트 상태
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const getCellGroupName = (id) =>
    CELL_GROUPS.find((c) => c.id === id)?.name || id;

  const isAdmin =
    currentUser &&
    (currentUser.email === SUPER_ADMIN_EMAIL ||
      adminEmails.includes(currentUser.email));

  // 오늘의 묵상 영상
  const todayDevotion = useMemo(
    () => devotions.find((d) => d.date === selectedDate) || devotions[0],
    [devotions, selectedDate]
  );

  // 나의 묵상 목록
  const myMeditations = useMemo(() => {
    if (!currentUser) return [];
    return meditations
      .filter((m) => m.userId === currentUser.uid)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [meditations, currentUser]);

  // 실제 작성된 묵상 글의 date 필드만 기준으로 출석 체크
  const completedDateSet = useMemo(() => {
    const set = new Set();
    myMeditations.forEach((m) => {
      if (m.date) set.add(m.date);
    });
    return set;
  }, [myMeditations]);

  const recentSevenDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, idx) => {
      const dateStr = getOffsetDateStr(idx - 6);
      return {
        date: dateStr,
        label: dateStr.slice(5).replace('-', '/'),
        completed: completedDateSet.has(dateStr),
      };
    });
  }, [completedDateSet]);

  // 속교회 나눔 목록 ('교역자'는 필터 드롭다운에서 제외)
  const publicMeditations = useMemo(() => {
    return meditations.filter((m) => {
      if (!m.isPublic) return false;
      if (cellFilter === 'all') return true;
      return m.cellGroup === cellFilter;
    });
  }, [meditations, cellFilter]);

  // 관리자 명단 정보 연결
  const adminList = useMemo(() => {
    return adminEmails.map((email) => {
      const matched = members.find((m) => m.email === email);
      return {
        email,
        name: matched?.name || '미등록 회원',
        cellGroup: matched?.cellGroup || '-',
        isSuper: email === SUPER_ADMIN_EMAIL,
      };
    });
  }, [adminEmails, members]);

  // 묵상 글 등록 (항상 selectedDate 기준으로 정확히 저장)
  const handlePostMeditation = (e) => {
    e.preventDefault();
    if (!meditationInput.trim() || !currentUser) return;

    const newItem = {
      id: `med-${Date.now()}`,
      userId: currentUser.uid,
      authorName: currentUser.name,
      cellGroup: currentUser.cellGroup,
      date: selectedDate,
      content: meditationInput.trim(),
      isPublic,
      likes: 0,
    };

    setMeditations((prev) => [newItem, ...prev]);
    setMeditationInput('');
    showToast(`${selectedDate} 묵상이 저장되었습니다.`);
  };

  // 공감 버튼
  const handleLike = (id) => {
    setMeditations((prev) =>
      prev.map((m) => (m.id === id ? { ...m, likes: m.likes + 1 } : m))
    );
  };

  // 회원 가입/로그인
  const handleAuthSubmit = (e) => {
    e.preventDefault();
    if (authMode === 'signup') {
      if (!authForm.name.trim() || !authForm.email.trim()) {
        showToast('이름과 이메일을 모두 입력해 주세요.');
        return;
      }
      const exists = members.find((m) => m.email === authForm.email.trim());
      if (exists) {
        showToast('이미 가입된 이메일입니다.');
        return;
      }
      const newUser = {
        uid: `user-${Date.now()}`,
        name: authForm.name.trim(),
        email: authForm.email.trim(),
        cellGroup: authForm.cellGroup,
      };
      setMembers((prev) => [...prev, newUser]);
      setCurrentUser(newUser);
      setActiveTab('today');
      showToast('회원가입이 완료되었습니다.');
    } else {
      const found = members.find((m) => m.email === authForm.email.trim());
      if (!found) {
        showToast('등록되지 않은 이메일입니다. 회원가입을 진행해 주세요.');
        return;
      }
      setCurrentUser(found);
      setActiveTab('today');
      showToast(`${found.name}님 환영합니다!`);
    }
  };

  // 회원 탈퇴 확인 처리 (프로필 + 작성 묵상 삭제 후 로그아웃)
  const handleConfirmWithdraw = () => {
    if (!currentUser) return;
    const uid = currentUser.uid;
    const email = currentUser.email;

    setMeditations((prev) => prev.filter((m) => m.userId !== uid));
    setMembers((prev) => prev.filter((m) => m.uid !== uid));
    setAdminEmails((prev) => prev.filter((e) => e !== email));
    setCurrentUser(null);
    setShowWithdrawModal(false);
    showToast('회원 탈퇴와 기존 묵상 삭제가 완료되었습니다.');
  };

  // 관리자: 성도 삭제
  const handleConfirmDeleteMember = () => {
    if (!memberToDelete) return;
    setMeditations((prev) =>
      prev.filter((m) => m.userId !== memberToDelete.uid)
    );
    setMembers((prev) => prev.filter((m) => m.uid !== memberToDelete.uid));
    setAdminEmails((prev) => prev.filter((e) => e !== memberToDelete.email));
    showToast(`${memberToDelete.name}님의 정보가 삭제되었습니다.`);
    setMemberToDelete(null);
  };

  // 관리자: 새 관리자 추가
  const handleAddAdmin = (e) => {
    e.preventDefault();
    const trimmed = newAdminEmail.trim();
    if (!trimmed) return;
    if (adminEmails.includes(trimmed)) {
      showToast('이미 관리자로 등록된 이메일입니다.');
      return;
    }
    setAdminEmails((prev) => [...prev, trimmed]);
    setNewAdminEmail('');
    showToast('새 관리자가 임명되었습니다.');
  };

  // 관리자: 다른 관리자 권한 해제
  const handleRemoveAdmin = (email) => {
    if (email === SUPER_ADMIN_EMAIL) {
      showToast('최고 관리자는 해제할 수 없습니다.');
      return;
    }
    setAdminEmails((prev) => prev.filter((e) => e !== email));
    showToast('관리자 권한이 해제되었습니다.');
  };

  // 관리자: 영상 등록
  const handleAddDevotion = (e) => {
    e.preventDefault();
    if (!newDevotion.title.trim()) return;
    setDevotions((prev) => [
      { id: `dev-${Date.now()}`, ...newDevotion },
      ...prev,
    ]);
    setNewDevotion({
      date: todayStr,
      title: '',
      scripture: '',
      videoUrl: '',
    });
    showToast('묵상 영상이 등록되었습니다.');
  };

  // 로그인 화면
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4 text-[#2C2A29]">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-6 border border-[#E9E4DB]">
          <div className="text-center mb-6">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#2B1142] text-[#E6C77E] flex items-center justify-center font-bold text-xl shadow-md mb-3">
              나돌묵
            </div>
            <h1 className="text-2xl font-bold text-[#2B1142]">
              나를 돌아보는 묵상
            </h1>
            <p className="text-sm text-gray-500 mt-1">한소망교회 묵상 나눔</p>
          </div>

          <div className="flex gap-2 mb-5 bg-[#F4F1EA] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                authMode === 'login'
                  ? 'bg-white shadow text-[#2B1142]'
                  : 'text-gray-500'
              }`}
            >
              로그인
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('signup')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                authMode === 'signup'
                  ? 'bg-white shadow text-[#2B1142]'
                  : 'text-gray-500'
              }`}
            >
              회원가입
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'signup' && (
              <div>
                <label className="block text-sm font-medium mb-1">이름</label>
                <input
                  type="text"
                  value={authForm.name}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, name: e.target.value })
                  }
                  placeholder="성함을 입력해 주세요"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#2B1142]"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">이메일</label>
              <input
                type="email"
                value={authForm.email}
                onChange={(e) =>
                  setAuthForm({ ...authForm, email: e.target.value })
                }
                placeholder="example@email.com"
                className="w-full px-3 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#2B1142]"
              />
            </div>

            {authMode === 'signup' && (
              <div>
                <label className="block text-sm font-medium mb-1">
                  소속 속교회
                </label>
                <select
                  value={authForm.cellGroup}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, cellGroup: e.target.value })
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#2B1142]"
                >
                  {CELL_GROUPS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#2B1142] text-white font-semibold hover:opacity-95 transition"
            >
              {authMode === 'login' ? '로그인하기' : '가입하고 시작하기'}
            </button>
          </form>

          {toast && (
            <div className="mt-4 text-center text-sm text-[#2B1142] bg-[#F3ECF8] py-2 px-3 rounded-xl">
              {toast}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#2C2A29] pb-24">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-20 bg-[#2B1142] text-white px-4 py-3 shadow-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight">나돌묵</h1>
            <p className="text-xs text-[#E6C77E]">
              {currentUser.name}님 · {getCellGroupName(currentUser.cellGroup)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCurrentUser(null)}
            className="flex items-center gap-1.5 text-xs bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-full transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            로그아웃
          </button>
        </div>
      </header>

      {/* 토스트 메시지 */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-[#2B1142] text-white text-sm px-4 py-2.5 rounded-full shadow-lg">
          {toast}
        </div>
      )}

      {/* 메인 콘텐츠 */}
      <main className="max-w-2xl mx-auto p-4 space-y-5">
        {/* TAB 1: 오늘의 묵상 */}
        {activeTab === 'today' && (
          <>
            <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E9E4DB]">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <span className="text-xs font-semibold text-[#2B1142] bg-[#F3ECF8] px-2.5 py-1 rounded-full">
                    {todayDevotion?.scripture || '오늘의 말씀'}
                  </span>
                  <h2 className="text-lg font-bold mt-2">
                    {todayDevotion?.title || '등록된 묵상 영상이 없습니다'}
                  </h2>
                </div>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="text-xs border border-gray-300 rounded-lg px-2 py-1"
                />
              </div>

              <div className="w-full aspect-video bg-gray-100 rounded-xl flex items-center justify-center text-gray-500 text-sm overflow-hidden">
                {todayDevotion?.videoUrl ? (
                  <div className="flex flex-col items-center gap-2 p-4 text-center">
                    <Video className="w-8 h-8 text-[#2B1142]" />
                    <p className="font-medium text-gray-700">
                      오늘의 묵상 영상이 준비되었습니다
                    </p>
                    <p className="text-xs text-gray-400 break-all">
                      {todayDevotion.videoUrl}
                    </p>
                  </div>
                ) : (
                  <span>영상 링크를 등록해 주세요.</span>
                )}
              </div>
            </section>

            <section className="bg-white rounded-2xl p-4 shadow-sm border border-[#E9E4DB]">
              <h3 className="font-bold text-base mb-3">묵상 나누기</h3>
              <form onSubmit={handlePostMeditation} className="space-y-3">
                <textarea
                  rows={4}
                  value={meditationInput}
                  onChange={(e) => setMeditationInput(e.target.value)}
                  placeholder="오늘 말씀을 통해 깨달은 점과 적용할 점을 기록해 보세요."
                  className="w-full p-3 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#2B1142] text-sm"
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm text-gray-600">
                    <input
                      type="checkbox"
                      checked={isPublic}
                      onChange={(e) => setIsPublic(e.target.checked)}
                      className="rounded"
                    />
                    속교회 나눔방에 공개
                  </label>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#2B1142] text-white text-sm font-semibold hover:opacity-95 transition"
                  >
                    저장하기
                  </button>
                </div>
              </form>
            </section>
          </>
        )}

        {/* TAB 2: 속교회 나눔 */}
        {activeTab === 'community' && (
          <section className="space-y-4">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#E9E4DB] flex items-center justify-between gap-3">
              <h2 className="font-bold text-base">속교회 나눔방</h2>
              {/* 교역자는 필터에서 제외 */}
              <select
                value={cellFilter}
                onChange={(e) => setCellFilter(e.target.value)}
                className="text-sm border border-gray-300 rounded-xl px-3 py-1.5 bg-white"
              >
                <option value="all">전체 속교회</option>
                {CELL_GROUPS.filter((c) => c.id !== 'pastor').map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {publicMeditations.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-gray-500 text-sm border border-[#E9E4DB]">
                아직 공유된 묵상이 없습니다.
              </div>
            ) : (
              publicMeditations.map((item) => (
                <article
                  key={item.id}
                  className="bg-white rounded-2xl p-4 shadow-sm border border-[#E9E4DB] space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span className="font-semibold text-[#2B1142]">
                      {item.authorName} · {getCellGroupName(item.cellGroup)}
                    </span>
                    <span>{item.date}</span>
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {item.content}
                  </p>
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleLike(item.id)}
                      className="flex items-center gap-1 text-xs text-rose-600 bg-rose-50 hover:bg-rose-100 px-3 py-1 rounded-full transition"
                    >
                      <Heart className="w-3.5 h-3.5" />
                      은혜 {item.likes}
                    </button>
                  </div>
                </article>
              ))
            )}
          </section>
        )}

        {/* TAB 3: 나의 묵상 */}
        {activeTab === 'my' && (
          <section className="space-y-4">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#E9E4DB]">
              <h2 className="font-bold text-base mb-3">최근 7일 묵상 출석</h2>
              <div className="grid grid-cols-7 gap-2">
                {recentSevenDays.map((day) => (
                  <div
                    key={day.date}
                    className={`flex flex-col items-center justify-center py-2.5 rounded-xl border text-xs ${
                      day.completed
                        ? 'bg-[#2B1142] text-white border-[#2B1142]'
                        : 'bg-[#FAF8F5] text-gray-400 border-gray-200'
                    }`}
                  >
                    <span className="mb-1">{day.label}</span>
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#E9E4DB] space-y-3">
              <h3 className="font-bold text-base">내가 작성한 묵상 기록</h3>
              {myMeditations.length === 0 ? (
                <p className="text-sm text-gray-500 py-4 text-center">
                  아직 작성한 묵상이 없습니다.
                </p>
              ) : (
                myMeditations.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E9E4DB]"
                  >
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                      <span className="font-medium text-[#2B1142]">
                        {m.date}
                      </span>
                      <span>{m.isPublic ? '공개' : '비공개'}</span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap">{m.content}</p>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setShowWithdrawModal(true)}
                className="text-xs text-rose-600 underline hover:text-rose-700"
              >
                회원 탈퇴
              </button>
            </div>
          </section>
        )}

        {/* TAB 4: 관리자 */}
        {activeTab === 'admin' && isAdmin && (
          <section className="space-y-4">
            <div className="flex gap-2 bg-white p-1.5 rounded-2xl border border-[#E9E4DB] shadow-sm">
              {[
                { id: 'videos', label: '영상 관리' },
                { id: 'members', label: '성도 명단' },
                { id: 'admins', label: '관리자 명단' },
              ].map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setAdminSubTab(sub.id)}
                  className={`flex-1 py-2 rounded-xl text-sm font-semibold transition ${
                    adminSubTab === sub.id
                      ? 'bg-[#2B1142] text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            {adminSubTab === 'videos' && (
              <form
                onSubmit={handleAddDevotion}
                className="bg-white rounded-2xl p-4 shadow-sm border border-[#E9E4DB] space-y-3"
              >
                <h3 className="font-bold text-base">묵상 영상 등록</h3>
                <input
                  type="date"
                  value={newDevotion.date}
                  onChange={(e) =>
                    setNewDevotion({ ...newDevotion, date: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
                />
                <input
                  type="text"
                  placeholder="제목"
                  value={newDevotion.title}
                  onChange={(e) =>
                    setNewDevotion({ ...newDevotion, title: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
                />
                <input
                  type="text"
                  placeholder="본문 말씀 (예: 시편 23:1-6)"
                  value={newDevotion.scripture}
                  onChange={(e) =>
                    setNewDevotion({
                      ...newDevotion,
                      scripture: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
                />
                <input
                  type="text"
                  placeholder="유튜브 임베드 주소"
                  value={newDevotion.videoUrl}
                  onChange={(e) =>
                    setNewDevotion({ ...newDevotion, videoUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#2B1142] text-white text-sm font-semibold flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  영상 등록하기
                </button>
              </form>
            )}

            {adminSubTab === 'members' && (
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#E9E4DB] space-y-3">
                <h3 className="font-bold text-base">
                  가입 성도 명단 ({members.length}명)
                </h3>
                <div className="divide-y divide-gray-100">
                  {members.map((m) => (
                    <div
                      key={m.uid}
                      className="py-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-sm">
                          {m.name}{' '}
                          <span className="text-xs font-normal text-gray-500">
                            · {getCellGroupName(m.cellGroup)}
                          </span>
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {m.email}
                        </p>
                      </div>
                      {m.email !== SUPER_ADMIN_EMAIL && (
                        <button
                          type="button"
                          onClick={() => setMemberToDelete(m)}
                          className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                          title="회원 삭제"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {adminSubTab === 'admins' && (
              <div className="bg-white rounded-2xl p-4 shadow-sm border border-[#E9E4DB] space-y-4">
                <h3 className="font-bold text-base">관리자 명단</h3>
                <form onSubmit={handleAddAdmin} className="flex gap-2">
                  <input
                    type="email"
                    placeholder="임명할 관리자 이메일"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border border-gray-300 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-[#2B1142] text-white text-sm font-semibold flex items-center gap-1"
                  >
                    <UserPlus className="w-4 h-4" />
                    임명
                  </button>
                </form>

                <div className="divide-y divide-gray-100">
                  {adminList.map((a) => (
                    <div
                      key={a.email}
                      className="py-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-sm">
                          {a.name}{' '}
                          <span className="text-xs font-normal text-gray-500">
                            ·{' '}
                            {a.cellGroup === '-'
                              ? '미등록'
                              : getCellGroupName(a.cellGroup)}
                          </span>
                          {a.isSuper && (
                            <span className="ml-1.5 text-[10px] bg-[#2B1142] text-[#E6C77E] px-2 py-0.5 rounded-full">
                              최고 관리자
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {a.email}
                        </p>
                      </div>
                      {!a.isSuper && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAdmin(a.email)}
                          className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                          title="권한 해제"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* 하단 탭 내비게이션 */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#E9E4DB] px-2 py-2 z-20">
        <div className="max-w-2xl mx-auto flex justify-around">
          {[
            { id: 'today', label: '오늘의 묵상', icon: BookOpen },
            { id: 'community', label: '속교회 나눔', icon: Users },
            { id: 'my', label: '나의 묵상', icon: Calendar },
            ...(isAdmin
              ? [{ id: 'admin', label: '관리자', icon: Shield }]
              : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl text-xs transition ${
                  active ? 'text-[#2B1142] font-bold' : 'text-gray-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* 회원 탈퇴 경고 모달 */}
      {showWithdrawModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2 text-rose-600 font-bold">
                <AlertTriangle className="w-5 h-5" />
                <span>정말 탈퇴하시겠습니까?</span>
              </div>
              <button
                type="button"
                onClick={() => setShowWithdrawModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-gray-600 leading-relaxed">
              탈퇴하시면 작성하신 모든 묵상 기록과 연속 출석 정보가 영구 삭제되며
              복구할 수 없습니다.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowWithdrawModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-700 text-sm font-semibold"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmWithdraw}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                탈퇴하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 관리자 성도 삭제 확인 모달 */}
      {memberToDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-2 text-rose-600 font-bold">
              <AlertTriangle className="w-5 h-5" />
              <span>성도 삭제 확인</span>
            </div>
            <p className="text-sm text-gray-600">
              <strong>{memberToDelete.name}</strong> ({memberToDelete.email})님의
              정보와 작성한 묵상 글을 모두 삭제하시겠습니까?
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMemberToDelete(null)}
                className="flex-1 py-2.5 rounded-xl bg-gray-100 text-gray-700 text-sm font-semibold"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteMember}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                삭제하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
