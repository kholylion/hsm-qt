import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  deleteUser
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  increment
} from 'firebase/firestore';
import {
  BookOpen,
  Users,
  Calendar as CalendarIcon,
  Settings,
  Flame,
  Lock,
  Globe,
  Heart,
  Sparkles,
  HandHeart,
  LogOut,
  PlayCircle,
  Clock,
  CheckCircle2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Plus,
  Send,
  AlertCircle,
  User,
  Music,
  Search,
  Shield
} from 'lucide-react';

// =====================================================================
// 1. Firebase 초기화 (전달해 주신 설정값 적용)
// =====================================================================
const firebaseConfig = {
  apiKey: "AIzaSyD9R9FSo6RYXlEFUw1X6Q-nyk1dZgstNNY",
  authDomain: "contemplation-575f9.firebaseapp.com",
  projectId: "contemplation-575f9",
  storageBucket: "contemplation-575f9.firebasestorage.app",
  messagingSenderId: "354213543051",
  appId: "1:354213543051:web:ea263c507d3f2750f0e88e",
  measurementId: "G-HZZMLZP7E9"
};

let app;
let auth;
let db;
try {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (err) {
  console.error("Firebase 초기화 오류:", err);
}

// =====================================================================
// 2. 상수 및 유틸리티 함수
// =====================================================================
const SUPER_ADMIN_EMAIL = 'byonghoony@gmail.com';

const CELL_GROUPS = [
  { id: 'cell-1', name: '1속교회' },
  { id: 'cell-2', name: '2속교회' },
  { id: 'cell-3', name: '3속교회' },
  { id: 'cell-4', name: '4속교회' },
  { id: 'cell-5', name: '5속교회' },
  { id: 'cell-6', name: '6속교회' },
  { id: 'cell-7', name: '7속교회' },
  { id: 'cell-8', name: '8속교회' },
  { id: 'cell-9', name: '9속교회' },
  { id: 'cell-10', name: '10속교회' },
  { id: 'cell-11', name: '11속교회' },
  { id: 'cell-12', name: '12속교회' },
  { id: 'youth', name: '청년교회' },
  { id: 'teen-high', name: '청소년교회(고)' },
  { id: 'teen-mid', name: '청소년교회(중)' },
  { id: 'attending', name: '출석 교인' },
  { id: 'pastor', name: '교역자' }
];

// KST(한국 시간) 기준 YYYY-MM-DD 문자열 반환
function getKSTDateString(offsetDays = 0) {
  const now = new Date();
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000 + offsetDays * 24 * 60 * 60 * 1000;
  const kstDate = new Date(kstMs);
  return kstDate.toISOString().split('T')[0];
}

// 날짜 포맷 (예: 2026년 12월 17일 목요일)
function formatKoreanDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  return `${y}년 ${m}월 ${d}일 (${weekdays[dateObj.getDay()]})`;
}

// 날짜 이동 (prev / next)
function shiftDateString(dateStr, deltaDays) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d + deltaDays);
  const ny = dateObj.getFullYear();
  const nm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const nd = String(dateObj.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

// 유튜브 주소에서 Embed URL 추출 (watch, youtu.be, shorts 지원)
function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const trimmed = url.trim();
    let videoId = '';
    if (trimmed.includes('youtu.be/')) {
      videoId = trimmed.split('youtu.be/')[1].split(/[?&]/)[0];
    } else if (trimmed.includes('youtube.com/watch')) {
      const urlObj = new URL(trimmed);
      videoId = urlObj.searchParams.get('v') || '';
    } else if (trimmed.includes('youtube.com/shorts/')) {
      videoId = trimmed.split('youtube.com/shorts/')[1].split(/[?&]/)[0];
    } else if (trimmed.includes('youtube.com/embed/')) {
      videoId = trimmed.split('youtube.com/embed/')[1].split(/[?&]/)[0];
    }
    return videoId ? `https://www.youtube.com/embed/${videoId}?rel=0` : null;
  } catch {
    return null;
  }
}

// 유튜브 oEmbed API로 영상 자체 제목 자동 가져오기
async function fetchYouTubeTitle(url) {
  try {
    const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(url.trim())}&format=json`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.title || null;
  } catch {
    return null;
  }
}

// 해당 날짜 오전 6시(KST)가 지났는지 확인
function isPublishedAtSixAM(dateStr) {
  const publishTime = new Date(`${dateStr}T06:00:00+09:00`).getTime();
  return Date.now() >= publishTime;
}

// Firebase Auth 오류 메시지를 친절한 한국어로 변환
function getKoreanAuthError(code) {
  switch (code) {
    case 'auth/email-already-in-use':
      return '이미 가입된 이메일 주소입니다.';
    case 'auth/invalid-email':
      return '올바른 이메일 형식이 아닙니다.';
    case 'auth/weak-password':
      return '비밀번호는 6자 이상으로 입력해 주세요.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return '이메일 또는 비밀번호가 올바르지 않습니다.';
    case 'auth/operation-not-allowed':
      return 'Firebase 콘솔에서 [Authentication > 이메일/비밀번호] 로그인을 먼저 켜주세요.';
    default:
      return '로그인 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
  }
}

// =====================================================================
// 한소망교회 로고 컴포넌트 (첨부해 주신 로고 디자인을 SVG로 구현)
// =====================================================================
function ChurchLogo({ variant = 'full', className = '' }) {
  if (variant === 'icon') {
    return (
      <svg
        viewBox="0 0 110 110"
        className={className}
        xmlns="http://www.w3.org/2000/svg"
        aria-label="한소망교회 심볼"
      >
        <defs>
          <radialGradient id="hsmBlueGradIcon" cx="32%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#00B4EE" />
            <stop offset="55%" stopColor="#0082C8" />
            <stop offset="100%" stopColor="#0066B3" />
          </radialGradient>
        </defs>
        {/* 지구/물결 원형 베이스 */}
        <path
          d="M 42 29 C 16 34 8 62 18 82 C 29 101 58 106 78 93 C 96 81 101 56 89 39 C 85 33 78 29 73 27 C 74 34 71 42 68 48 C 77 54 83 66 80 78 C 76 92 58 98 43 93 C 30 89 23 76 26 62 C 28 50 36 39 42 29 Z"
          fill="url(#hsmBlueGradIcon)"
        />
        {/* 흰색 펼쳐진 성경/S 곡선 */}
        <path
          d="M 46 31 C 34 45 31 63 31 78 C 44 74 58 73 67 76 C 69 62 68 43 60 31 C 62 43 63 59 61 72 C 52 70 43 71 36 73 C 37 60 39 44 46 31 Z"
          fill="#FFFFFF"
        />
        {/* 주황색 십자가 */}
        <path
          d="M 49 7 C 50.5 7 51.5 14 51.5 23 C 58 23.2 66 23.8 66 25 C 66 26.2 58 26.8 51.5 27 C 51.2 40 50.2 55 49 55 C 47.8 55 46.8 40 46.5 27 C 40 26.8 32 26.2 32 25 C 32 23.8 40 23.2 46.5 23 C 46.5 14 47.5 7 49 7 Z"
          fill="#E85A0C"
        />
      </svg>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <ChurchLogo variant="icon" className="w-10 h-10 shrink-0" />
      <div className="flex flex-col leading-none text-left">
        <span className="text-[10px] font-bold tracking-[0.14em] text-[#6E7275]">
          한국의 소망
        </span>
        <span className="text-[20px] font-extrabold tracking-tight text-[#6E7275] mt-0.5">
          한소망교회
        </span>
      </div>
    </div>
  );
}

// =====================================================================
// 3. 메인 애플리케이션 컴포넌트
// =====================================================================
export default function App() {
  // 인증 및 사용자 상태
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  // 탭 및 날짜 상태
  const [activeTab, setActiveTab] = useState('today'); // today | cell | my | admin
  const [adminSubTab, setAdminSubTab] = useState('devotion'); // devotion | members | admins
  const [selectedDate, setSelectedDate] = useState(getKSTDateString(0));
  const [boardCellFilter, setBoardCellFilter] = useState('ALL');
  const [showCalendar, setShowCalendar] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const [y, m] = getKSTDateString(0).split('-').map(Number);
    return { year: y, month: m }; // month: 1~12
  });

  // 데이터 상태
  const [devotions, setDevotions] = useState({}); // { '2026-12-17': { ... } }
  const [publicMeditations, setPublicMeditations] = useState([]);
  const [myMeditations, setMyMeditations] = useState([]);
  const [myReactions, setMyReactions] = useState({}); // { meditationId: ['amen', 'grace'] }
  const [memberList, setMemberList] = useState([]); // 관리자용 성도 명단
  const [memberSearch, setMemberSearch] = useState('');

  // 토스트 알림 상태
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  // 로그인/회원가입 폼 상태
  const [authMode, setAuthMode] = useState('login'); // login | signup
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [cellSelect, setCellSelect] = useState(CELL_GROUPS[0].id);
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // 묵상 작성 폼 상태
  const [meditationText, setMeditationText] = useState('');
  const [isPublicPost, setIsPublicPost] = useState(true);
  const [submittingPost, setSubmittingPost] = useState(false);

  // 관리자 예약 등록 폼 상태
  const [adminDate, setAdminDate] = useState(getKSTDateString(0));
  const [adminYoutubeUrl, setAdminYoutubeUrl] = useState('');
  const [submittingAdmin, setSubmittingAdmin] = useState(false);

  // 관리자 권한 목록 및 입력 폼 상태
  const [adminEmails, setAdminEmails] = useState([SUPER_ADMIN_EMAIL]);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [submittingAdminRole, setSubmittingAdminRole] = useState(false);

  // 회원 탈퇴 확인 경고창 상태
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  // 관리자 성도 삭제 확인 경고창 상태
  const [memberToDelete, setMemberToDelete] = useState(null);
  const [deletingMember, setDeletingMember] = useState(false);

  const todayStr = getKSTDateString(0);

  // 현재 로그인한 사용자가 관리자인지 판별
  const isAdmin = useMemo(() => {
    if (isDemoMode) return true; // 체험 모드에서는 테스트 편의를 위해 관리자 탭 표시
    const currentEmail = (user?.email || '').toLowerCase();
    if (!currentEmail) return false;
    return (
      currentEmail === SUPER_ADMIN_EMAIL.toLowerCase() ||
      adminEmails.includes(currentEmail) ||
      userProfile?.role === 'admin'
    );
  }, [isDemoMode, user, adminEmails, userProfile]);

  // -------------------------------------------------------------------
  // 1) Firebase Auth 상태 감지 (로딩 화면 해제)
  // -------------------------------------------------------------------
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setIsDemoMode(false);
        try {
          const userRef = doc(db, 'users', currentUser.uid);
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            setUserProfile(snap.data());
          } else {
            const fallbackCell = CELL_GROUPS[0];
            const profile = {
              uid: currentUser.uid,
              name: currentUser.displayName || '성도',
              email: currentUser.email || '',
              cellId: fallbackCell.id,
              cellName: fallbackCell.name,
              role:
                (currentUser.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()
                  ? 'admin'
                  : 'member',
              streakCount: 0,
              lastCompletedDate: null
            };
            await setDoc(userRef, profile);
            setUserProfile(profile);
          }
        } catch (err) {
          console.error('사용자 프로필 조회 오류:', err);
          setUserProfile({
            uid: currentUser.uid,
            name: currentUser.displayName || '성도',
            cellId: CELL_GROUPS[0].id,
            cellName: CELL_GROUPS[0].name,
            streakCount: 0,
            lastCompletedDate: null
          });
        }
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // -------------------------------------------------------------------
  // 2) Firestore 실시간 데이터 구독 (묵상 영상 / 공개 나눔 / 내 묵상)
  // -------------------------------------------------------------------
  useEffect(() => {
    if (isDemoMode || !user || !db) return;

    const unsubDevotions = onSnapshot(
      collection(db, 'devotions'),
      (snap) => {
        const map = {};
        snap.forEach((d) => {
          map[d.id] = { id: d.id, ...d.data() };
        });
        setDevotions(map);
      },
      (err) => console.error('묵상 영상 구독 오류:', err)
    );

    const publicQuery = query(
      collection(db, 'meditations'),
      where('isPublic', '==', true)
    );
    const unsubPublic = onSnapshot(
      publicQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        setPublicMeditations(list);
      },
      (err) => console.error('공개 묵상 구독 오류:', err)
    );

    const myQuery = query(
      collection(db, 'meditations'),
      where('userId', '==', user.uid)
    );
    const unsubMy = onSnapshot(
      myQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        setMyMeditations(list);
      },
      (err) => console.error('내 묵상 구독 오류:', err)
    );

    const unsubAdmins = onSnapshot(
      doc(db, 'settings', 'admins'),
      (snap) => {
        if (snap.exists()) {
          const list = Array.isArray(snap.data().emails) ? snap.data().emails : [];
          const normalized = Array.from(
            new Set([SUPER_ADMIN_EMAIL.toLowerCase(), ...list.map((e) => String(e).toLowerCase())])
          );
          setAdminEmails(normalized);
        } else {
          setAdminEmails([SUPER_ADMIN_EMAIL.toLowerCase()]);
        }
      },
      (err) => console.error('관리자 목록 구독 오류:', err)
    );

    return () => {
      unsubDevotions();
      unsubPublic();
      unsubMy();
      unsubAdmins();
    };
  }, [user, isDemoMode]);

  // -------------------------------------------------------------------
  // 2-1) 관리자 전용: 가입한 성도 명단 실시간 구독
  // -------------------------------------------------------------------
  useEffect(() => {
    if (isDemoMode || !user || !db || !isAdmin) return;

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ko'));
        setMemberList(list);
      },
      (err) => console.error('성도 명단 구독 오류:', err)
    );

    return () => unsubUsers();
  }, [user, isDemoMode, isAdmin]);

  // -------------------------------------------------------------------
  // 로그인 / 회원가입 / 데모 체험 / 로그아웃 핸들러
  // -------------------------------------------------------------------
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      if (authMode === 'signup') {
        const cred = await createUserWithEmailAndPassword(
          auth,
          emailInput.trim(),
          passwordInput
        );
        await updateProfile(cred.user, { displayName: nameInput.trim() });
        const selectedCell =
          CELL_GROUPS.find((c) => c.id === cellSelect) || CELL_GROUPS[0];
        const profile = {
          uid: cred.user.uid,
          name: nameInput.trim(),
          email: emailInput.trim(),
          cellId: selectedCell.id,
          cellName: selectedCell.name,
          role:
            emailInput.trim().toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()
              ? 'admin'
              : 'member',
          streakCount: 0,
          lastCompletedDate: null,
          createdAt: serverTimestamp()
        };
        await setDoc(doc(db, 'users', cred.user.uid), profile);
        setUserProfile(profile);
        showToast('회원가입이 완료되었습니다. 환영합니다!');
      } else {
        await signInWithEmailAndPassword(auth, emailInput.trim(), passwordInput);
        showToast('오늘도 말씀 안에서 은혜로운 하루 되세요.');
      }
    } catch (err) {
      setAuthError(getKoreanAuthError(err.code));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleStartDemoMode = () => {
    setIsDemoMode(true);
    setUserProfile({
      uid: 'demo-user',
      name: '김은혜',
      cellId: 'cell-1',
      cellName: '1속교회',
      streakCount: 5,
      lastCompletedDate: getKSTDateString(-1)
    });
    setDevotions({
      [todayStr]: {
        id: todayStr,
        date: todayStr,
        title: '오늘의 말씀 묵상 (체험용 샘플)',
        scripture: '',
        youtubeUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        publishAt: `${todayStr}T06:00:00+09:00`
      }
    });
    setPublicMeditations([
      {
        id: 'demo-post-1',
        date: todayStr,
        userName: '이평안',
        cellId: 'cell-1',
        cellName: '1속교회',
        content: '오늘 말씀을 들으며 염려를 내려놓고 주님께 맡기는 하루가 되기를 결단했습니다.',
        isPublic: true,
        reactions: { amen: 4, grace: 3, thanks: 2, praise: 1 }
      }
    ]);
    setMyMeditations([
      {
        id: 'demo-my-1',
        date: getKSTDateString(-1),
        content: '작은 일에도 감사하며 나를 돌아보는 시간을 가졌습니다.',
        isPublic: false
      }
    ]);
    setMemberList([
      { id: 'demo-user', uid: 'demo-user', name: '김은혜', cellName: '1속교회', email: 'grace@example.com' },
      { id: 'demo-2', uid: 'demo-2', name: '이평안', cellName: '1속교회', email: 'peace@example.com' }
    ]);
    showToast('체험 모드로 접속했습니다. 자유롭게 눌러보세요!', 'info');
  };

  const handleLogout = async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setUserProfile(null);
      setActiveTab('today');
      return;
    }
    try {
      await signOut(auth);
      showToast('로그아웃되었습니다.', 'info');
    } catch (err) {
      console.error('로그아웃 오류:', err);
    }
  };

  // 회원 탈퇴 처리 (작성한 묵상 + 프로필 + 로그인 계정 완전 삭제)
  const handleWithdrawAccount = async () => {
    setWithdrawing(true);
    try {
      if (isDemoMode) {
        setShowWithdrawModal(false);
        setIsDemoMode(false);
        setUserProfile(null);
        setMyMeditations([]);
        setActiveTab('today');
        showToast('체험 모드에서 탈퇴(초기화)되었습니다.', 'info');
        return;
      }

      if (!user) return;
      const targetUid = user.uid;

      // 1) 내가 작성한 묵상 글 모두 삭제 (개별 실패해도 탈퇴 진행)
      try {
        const myQuery = query(collection(db, 'meditations'), where('userId', '==', targetUid));
        const snap = await getDocs(myQuery);
        await Promise.allSettled(snap.docs.map((d) => deleteDoc(doc(db, 'meditations', d.id))));
      } catch (medErr) {
        console.warn('묵상 글 정리 중 일부 오류:', medErr);
      }

      // 2) 내 사용자 프로필 삭제 (실패해도 계정 삭제는 반드시 진행)
      try {
        await deleteDoc(doc(db, 'users', targetUid));
      } catch (userDocErr) {
        console.warn('사용자 프로필 삭제 중 오류:', userDocErr);
      }

      // 3) Firebase Auth 로그인 계정 삭제 (재가입 가능하도록 반드시 실행)
      await deleteUser(user);

      setShowWithdrawModal(false);
      setMyMeditations([]);
      setUser(null);
      setUserProfile(null);
      setActiveTab('today');
      showToast('회원 탈퇴가 완료되었습니다. 작성하신 묵상과 계정이 모두 삭제되었습니다.', 'info');
    } catch (err) {
      console.error('회원 탈퇴 오류:', err);
      if (err.code === 'auth/requires-recent-login') {
        showToast('보안을 위해 로그아웃 후 다시 로그인한 뒤 탈퇴를 진행해 주세요.', 'error');
      } else {
        showToast('탈퇴 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.', 'error');
      }
      setShowWithdrawModal(false);
    } finally {
      setWithdrawing(false);
    }
  };

  // 관리자: 잘못 가입한 성도 명단 삭제 (프로필 + 작성한 묵상 글 삭제)
  const handleAdminDeleteMember = async () => {
    if (!memberToDelete || !isAdmin) return;
    setDeletingMember(true);
    try {
      const targetUid = memberToDelete.uid || memberToDelete.id;
      if (isDemoMode) {
        setMemberList((prev) => prev.filter((m) => m.id !== memberToDelete.id));
        setPublicMeditations((prev) => prev.filter((p) => p.userId !== targetUid));
      } else {
        // 1) 해당 성도가 작성한 모든 묵상 글 삭제
        const medQuery = query(collection(db, 'meditations'), where('userId', '==', targetUid));
        const medSnap = await getDocs(medQuery);
        await Promise.allSettled(medSnap.docs.map((d) => deleteDoc(doc(db, 'meditations', d.id))));

        // 2) 성도 프로필 문서 삭제
        await deleteDoc(doc(db, 'users', memberToDelete.id));
      }
      showToast(`${memberToDelete.name || '성도'} 님의 명단과 묵상 기록이 삭제되었습니다.`, 'info');
      setMemberToDelete(null);
    } catch (err) {
      console.error('성도 삭제 오류:', err);
      showToast('성도 삭제 중 오류가 발생했습니다. Firebase 규칙을 확인해 주세요.', 'error');
    } finally {
      setDeletingMember(false);
    }
  };

  // -------------------------------------------------------------------
  // 묵상 작성 및 공감 버튼 핸들러
  // -------------------------------------------------------------------
  const handlePostMeditation = async (e) => {
    e.preventDefault();
    if (!meditationText.trim()) {
      showToast('묵상 내용을 입력해 주세요.', 'error');
      return;
    }

    setSubmittingPost(true);
    try {
      const newPost = {
        date: selectedDate,
        userId: isDemoMode ? 'demo-user' : user.uid,
        userName: userProfile?.name || '성도',
        cellId: userProfile?.cellId || CELL_GROUPS[0].id,
        cellName: userProfile?.cellName || CELL_GROUPS[0].name,
        content: meditationText.trim(),
        isPublic: isPublicPost,
        reactions: { amen: 0, grace: 0, thanks: 0, praise: 0 },
        createdAt: isDemoMode ? new Date().toISOString() : serverTimestamp()
      };

      if (isDemoMode) {
        const demoId = `demo-${Date.now()}`;
        setMyMeditations((prev) => [{ id: demoId, ...newPost }, ...prev]);
        if (isPublicPost) {
          setPublicMeditations((prev) => [{ id: demoId, ...newPost }, ...prev]);
        }
      } else {
        await addDoc(collection(db, 'meditations'), newPost);
      }

      // 연속 묵상 출석 체크 업데이트
      if (selectedDate === todayStr && userProfile?.lastCompletedDate !== todayStr) {
        const yesterdayStr = getKSTDateString(-1);
        const nextStreak =
          userProfile?.lastCompletedDate === yesterdayStr
            ? (userProfile?.streakCount || 0) + 1
            : 1;
        setUserProfile((prev) => ({
          ...prev,
          streakCount: nextStreak,
          lastCompletedDate: todayStr
        }));
        if (!isDemoMode && user) {
          await updateDoc(doc(db, 'users', user.uid), {
            streakCount: nextStreak,
            lastCompletedDate: todayStr
          });
        }
      }

      setMeditationText('');
      showToast('오늘의 묵상이 등록되었습니다!');
    } catch (err) {
      console.error('묵상 등록 오류:', err);
      showToast('묵상 등록 중 오류가 발생했습니다.', 'error');
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleReaction = async (postId, type) => {
    const currentList = myReactions[postId] || [];
    const alreadyReacted = currentList.includes(type);
    const delta = alreadyReacted ? -1 : 1;

    setMyReactions((prev) => ({
      ...prev,
      [postId]: alreadyReacted
        ? currentList.filter((t) => t !== type)
        : [...currentList, type]
    }));

    setPublicMeditations((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const currentCount = post.reactions?.[type] || 0;
        return {
          ...post,
          reactions: {
            ...post.reactions,
            [type]: Math.max(0, currentCount + delta)
          }
        };
      })
    );

    if (!isDemoMode && db) {
      try {
        await updateDoc(doc(db, 'meditations', postId), {
          [`reactions.${type}`]: increment(delta)
        });
      } catch (err) {
        console.error('공감 업데이트 오류:', err);
      }
    }
  };

  // 관리자: 부적절한 공개 묵상 글 삭제
  const handleDeleteMeditation = async (postId) => {
    if (!isAdmin) return;
    try {
      setPublicMeditations((prev) => prev.filter((post) => post.id !== postId));
      setMyMeditations((prev) => prev.filter((post) => post.id !== postId));
      if (!isDemoMode && db) {
        await deleteDoc(doc(db, 'meditations', postId));
      }
      showToast('해당 묵상 나눔 글이 삭제되었습니다.', 'info');
    } catch (err) {
      console.error('묵상 글 삭제 오류:', err);
      showToast('글 삭제 중 오류가 발생했습니다.', 'error');
    }
  };

  // -------------------------------------------------------------------
  // 관리자: 유튜브 묵상 영상 예약 등록 (주소만 입력하면 제목 자동 추출)
  // -------------------------------------------------------------------
  const handleSaveDevotion = async (e) => {
    e.preventDefault();
    if (!adminDate || !adminYoutubeUrl.trim()) {
      showToast('날짜와 유튜브 주소를 입력해 주세요.', 'error');
      return;
    }
    const embedUrl = getYouTubeEmbedUrl(adminYoutubeUrl);
    if (!embedUrl) {
      showToast('올바른 유튜브 주소(watch?v=... 또는 youtu.be/...)를 입력해 주세요.', 'error');
      return;
    }

    setSubmittingAdmin(true);
    try {
      const fetchedTitle = await fetchYouTubeTitle(adminYoutubeUrl);
      const finalTitle = fetchedTitle || `${adminDate} 오늘의 묵상`;

      const payload = {
        date: adminDate,
        title: finalTitle,
        scripture: '',
        youtubeUrl: adminYoutubeUrl.trim(),
        publishAt: `${adminDate}T06:00:00+09:00`,
        updatedAt: isDemoMode ? new Date().toISOString() : serverTimestamp()
      };

      if (isDemoMode) {
        setDevotions((prev) => ({ ...prev, [adminDate]: { id: adminDate, ...payload } }));
      } else {
        await setDoc(doc(db, 'devotions', adminDate), payload, { merge: true });
      }

      showToast(`"${finalTitle}" (${adminDate} 새벽 6시 공개) 예약 완료!`);
      setAdminYoutubeUrl('');
    } catch (err) {
      console.error("예약 등록 오류:", err);
      showToast('등록 중 오류가 발생했습니다.', 'error');
    } finally {
      setSubmittingAdmin(false);
    }
  };

  const handleDeleteDevotion = async (dateKey) => {
    try {
      if (isDemoMode) {
        setDevotions((prev) => {
          const next = { ...prev };
          delete next[dateKey];
          return next;
        });
      } else {
        await deleteDoc(doc(db, 'devotions', dateKey));
      }
      showToast(`${dateKey} 묵상 영상이 삭제되었습니다.`);
    } catch (err) {
      console.error("삭제 오류:", err);
      showToast('삭제에 실패했습니다.', 'error');
    }
  };

  // -------------------------------------------------------------------
  // 관리자 권한 부여 / 해제
  // -------------------------------------------------------------------
  const handleAddAdminEmail = async (e) => {
    e.preventDefault();
    const targetEmail = newAdminEmail.trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes('@')) {
      showToast('올바른 이메일 주소를 입력해 주세요.', 'error');
      return;
    }
    if (adminEmails.includes(targetEmail)) {
      showToast('이미 관리자로 등록된 이메일입니다.', 'info');
      return;
    }

    setSubmittingAdminRole(true);
    try {
      const updatedList = Array.from(new Set([SUPER_ADMIN_EMAIL.toLowerCase(), ...adminEmails, targetEmail]));
      if (isDemoMode) {
        setAdminEmails(updatedList);
      } else {
        await setDoc(
          doc(db, 'settings', 'admins'),
          { emails: updatedList, updatedAt: serverTimestamp() },
          { merge: true }
        );
      }
      setNewAdminEmail('');
      showToast(`${targetEmail} 님에게 관리자 권한을 부여했습니다.`);
    } catch (err) {
      console.error('관리자 권한 부여 오류:', err);
      showToast('권한 부여 중 오류가 발생했습니다.', 'error');
    } finally {
      setSubmittingAdminRole(false);
    }
  };

  const handleRemoveAdminEmail = async (emailToRemove) => {
    const target = emailToRemove.toLowerCase();
    if (target === SUPER_ADMIN_EMAIL.toLowerCase()) {
      showToast('최고 관리자 계정은 해제할 수 없습니다.', 'error');
      return;
    }
    try {
      const updatedList = adminEmails.filter((e) => e.toLowerCase() !== target);
      if (isDemoMode) {
        setAdminEmails(updatedList);
      } else {
        await setDoc(
          doc(db, 'settings', 'admins'),
          { emails: updatedList, updatedAt: serverTimestamp() },
          { merge: true }
        );
      }
      showToast(`${target} 님의 관리자 권한이 해제되었습니다.`, 'info');
    } catch (err) {
      console.error('관리자 권한 해제 오류:', err);
      showToast('권한 해제 중 오류가 발생했습니다.', 'error');
    }
  };

  // 필터링된 목장 나눔방 글
  const filteredPublicPosts = useMemo(() => {
    return publicMeditations.filter((post) => {
      if (boardCellFilter !== 'ALL' && post.cellId !== boardCellFilter) return false;
      return true;
    });
  }, [publicMeditations, boardCellFilter]);

  // 검색 필터링된 성도 명단
  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return memberList;
    return memberList.filter(
      (m) =>
        (m.name || '').toLowerCase().includes(q) ||
        (m.cellName || '').toLowerCase().includes(q) ||
        (m.email || '').toLowerCase().includes(q)
    );
  }, [memberList, memberSearch]);

  // 관리자 명단 (이메일 목록과 가입 성도 정보 매칭)
  const adminDetailsList = useMemo(() => {
    return adminEmails.map((em) => {
      const lower = em.toLowerCase();
      const matched = memberList.find((m) => (m.email || '').toLowerCase() === lower);
      return {
        email: em,
        name: matched?.name || (lower === SUPER_ADMIN_EMAIL.toLowerCase() ? '최고 관리자' : '미가입(예정)'),
        cellName: matched?.cellName || '-',
        isSuperAdmin: lower === SUPER_ADMIN_EMAIL.toLowerCase()
      };
    });
  }, [adminEmails, memberList]);

  // 최근 7일 출석 체크 날짜 배열
  const recentSevenDays = useMemo(() => {
    const arr = [];
    for (let i = 6; i >= 0; i--) {
      const dStr = getKSTDateString(-i);
      const completed =
        myMeditations.some((m) => m.date === dStr) ||
        (isDemoMode && i > 0 && i <= 5);
      arr.push({
        date: dStr,
        dayNum: Number(dStr.split('-')[2]),
        completed,
        isToday: i === 0
      });
    }
    return arr;
  }, [myMeditations, isDemoMode]);

  // 묵상 완료 날짜 Set (달력 체크용)
  const completedDateSet = useMemo(() => {
    const set = new Set(myMeditations.map((m) => m.date).filter(Boolean));
    if (isDemoMode) {
      for (let i = 1; i <= 5; i++) {
        set.add(getKSTDateString(-i));
      }
    }
    return set;
  }, [myMeditations, isDemoMode]);

  // 현재 선택된 달력의 날짜 배열 생성
  const calendarDays = useMemo(() => {
    const { year, month } = calendarMonth;
    const firstDayWeekday = new Date(year, month - 1, 1).getDay(); // 0(일) ~ 6(토)
    const daysInMonth = new Date(year, month, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDayWeekday; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        day,
        dateStr,
        completed: completedDateSet.has(dateStr),
        isToday: dateStr === todayStr
      });
    }
    return cells;
  }, [calendarMonth, completedDateSet, todayStr]);

  const handleShiftCalendarMonth = (delta) => {
    setCalendarMonth((prev) => {
      const d = new Date(prev.year, prev.month - 1 + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() + 1 };
    });
  };

  const currentDevotion = devotions[selectedDate];
  const isCurrentPublished = isPublishedAtSixAM(selectedDate);
  const currentEmbedUrl = currentDevotion ? getYouTubeEmbedUrl(currentDevotion.youtubeUrl) : null;

  // ===================================================================
  // 로딩 화면
  // ===================================================================
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#C59B48]/30 border-t-[#C59B48] rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#6B655E] font-medium">나를 돌아보는 묵상을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  // ===================================================================
  // 로그인 / 회원가입 화면
  // ===================================================================
  if (!user && !isDemoMode) {
    return (
      <div className="min-h-screen bg-[#EFECE6] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#FAF8F5] rounded-3xl shadow-xl overflow-hidden border border-[#E5DFD3]">
          <div className="bg-gradient-to-b from-[#2C2A29] to-[#3E3A36] text-white px-7 pt-8 pb-8 text-center">
            <p className="text-sm font-semibold tracking-widest text-[#E2C27A] mb-2">
              한소망교회
            </p>
            <h1 className="text-2xl font-bold tracking-tight">나를 돌아보는 묵상</h1>
            <p className="text-xs text-[#D1CBC2] mt-1.5">말씀으로 성찰하는 삶, 함께 나누는 은혜</p>
          </div>

          <div className="p-7">
            <div className="flex bg-[#EFECE6] p-1 rounded-xl mb-6">
              <button
                onClick={() => { setAuthMode('login'); setAuthError(''); }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                  authMode === 'login' ? 'bg-white text-[#2C2A29] shadow-sm' : 'text-[#7A736A]'
                }`}
              >
                로그인
              </button>
              <button
                onClick={() => { setAuthMode('signup'); setAuthError(''); }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                  authMode === 'signup' ? 'bg-white text-[#2C2A29] shadow-sm' : 'text-[#7A736A]'
                }`}
              >
                성도 회원가입
              </button>
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#5A544C] mb-1.5">이름(실명)</label>
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="예: 김은혜"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DED8CC] text-sm focus:outline-none focus:ring-2 focus:ring-[#C59B48]/50"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5A544C] mb-1.5">소속 속교회 선택</label>
                    <select
                      value={cellSelect}
                      onChange={(e) => setCellSelect(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DED8CC] text-sm focus:outline-none focus:ring-2 focus:ring-[#C59B48]/50"
                    >
                      {CELL_GROUPS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#5A544C] mb-1.5">이메일</label>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="example@church.kr"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DED8CC] text-sm focus:outline-none focus:ring-2 focus:ring-[#C59B48]/50"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5A544C] mb-1.5">비밀번호</label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="6자 이상 입력"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DED8CC] text-sm focus:outline-none focus:ring-2 focus:ring-[#C59B48]/50"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 rounded-xl bg-[#C59B48] hover:bg-[#B2893B] text-white font-semibold text-sm shadow-md transition disabled:opacity-60"
              >
                {authSubmitting
                  ? '처리 중...'
                  : authMode === 'signup'
                  ? '가입하고 묵상 시작하기'
                  : '로그인'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ===================================================================
  // 메인 앱 화면 (모바일 최적화 컨테이너)
  // ===================================================================
  return (
    <div className="min-h-screen bg-[#E9E4DB] flex justify-center">
      <div className="w-full max-w-md min-h-screen bg-[#FAF8F5] text-[#2C2A29] shadow-2xl flex flex-col relative">
        {/* 상단 토스트 알림 */}
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm">
            <div
              className={`px-4 py-3 rounded-2xl shadow-lg text-xs font-semibold flex items-center gap-2 ${
                toast.type === 'error'
                  ? 'bg-red-600 text-white'
                  : toast.type === 'info'
                  ? 'bg-[#2C2A29] text-white'
                  : 'bg-[#2F5233] text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{toast.message}</span>
            </div>
          </div>
        )}

        {/* 상단 헤더 */}
        <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#EAE4D8] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white border border-[#EAE4D8] shadow-sm flex items-center justify-center shrink-0">
              <ChurchLogo variant="icon" className="w-7 h-7" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="text-[16px] font-bold tracking-tight text-[#2C2A29] truncate">나를 돌아보는 묵상</h1>
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-100 text-[#9A7123] text-[10px] font-bold shrink-0">
                  <Flame className="w-3 h-3 fill-[#C59B48] text-[#C59B48]" />
                  {userProfile?.streakCount || 0}일
                </span>
              </div>
              <p className="text-[11px] text-[#7A736A] mt-0.5 truncate">
                한소망교회 · {userProfile?.cellName} · {userProfile?.name}님
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="로그아웃"
            className="p-2 rounded-xl text-[#7A736A] hover:bg-[#EFECE6] hover:text-[#2C2A29] transition shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </header>

        {/* 메인 콘텐츠 영역 */}
        <main className="flex-1 px-4 pt-4 pb-24 overflow-y-auto">
          {/* =======================================================
              TAB 1: 오늘의 묵상 (영상 시청 + 묵상 작성)
             ======================================================= */}
          {activeTab === 'today' && (
            <div className="space-y-4">
              {/* 날짜 선택 바 */}
              <div className="bg-white rounded-2xl p-2 border border-[#ECE6DA] shadow-sm flex items-center justify-between">
                <button
                  onClick={() => setSelectedDate(shiftDateString(selectedDate, -1))}
                  className="p-2 rounded-xl hover:bg-[#F5F2EC] text-[#5A544C]"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="text-center">
                  <p className="text-sm font-bold text-[#2C2A29]">{formatKoreanDate(selectedDate)}</p>
                  {selectedDate === todayStr && (
                    <span className="text-[10px] font-semibold text-[#C59B48]">오늘의 말씀</span>
                  )}
                </div>
                <button
                  onClick={() => setSelectedDate(shiftDateString(selectedDate, 1))}
                  disabled={selectedDate >= todayStr}
                  className="p-2 rounded-xl hover:bg-[#F5F2EC] text-[#5A544C] disabled:opacity-30"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              {/* 오늘의 묵상 영상 카드 */}
              <div className="bg-white rounded-3xl overflow-hidden border border-[#ECE6DA] shadow-sm">
                {!currentDevotion ? (
                  <div className="py-12 px-6 text-center space-y-2">
                    <PlayCircle className="w-10 h-10 text-[#D4CDC0] mx-auto" />
                    <p className="text-sm font-semibold text-[#5A544C]">
                      등록된 묵상 영상이 없습니다.
                    </p>
                    <p className="text-xs text-[#8C857B]">
                      하단의 [관리자] 탭에서 유튜브 주소를 등록해 보세요.
                    </p>
                  </div>
                ) : !isCurrentPublished ? (
                  <div className="py-12 px-6 text-center space-y-3 bg-gradient-to-b from-[#FAF7F0] to-white">
                    <div className="w-12 h-12 rounded-2xl bg-[#C59B48]/15 flex items-center justify-center mx-auto">
                      <Clock className="w-6 h-6 text-[#C59B48]" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#2C2A29]">
                        오늘의 묵상 영상은 새벽 6시에 열립니다
                      </p>
                      <p className="text-xs text-[#7A736A] mt-1">
                        {currentDevotion.scripture && `${currentDevotion.scripture} · `}잠시 기도로 준비해 주세요.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="aspect-video bg-black w-full">
                      {currentEmbedUrl ? (
                        <iframe
                          className="w-full h-full"
                          src={currentEmbedUrl}
                          title={currentDevotion.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-white text-xs">
                          유튜브 주소를 불러올 수 없습니다.
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      {currentDevotion.scripture && (
                        <span className="inline-block text-[11px] font-bold text-[#C59B48] bg-[#C59B48]/10 px-2.5 py-0.5 rounded-full mb-1.5">
                          {currentDevotion.scripture}
                        </span>
                      )}
                      <h2 className="text-base font-bold text-[#2C2A29]">{currentDevotion.title}</h2>
                    </div>
                  </>
                )}
              </div>

              {/* 나를 돌아보는 묵상 나눔 작성 */}
              <form
                onSubmit={handlePostMeditation}
                className="bg-white rounded-3xl p-5 border border-[#ECE6DA] shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#2C2A29] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#C59B48]" />
                    나를 돌아보는 묵상 나눔
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsPublicPost((prev) => !prev)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                      isPublicPost
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-gray-100 text-gray-600 border border-gray-200'
                    }`}
                  >
                    {isPublicPost ? (
                      <>
                        <Globe className="w-3 h-3" /> 공개 (속교회 나눔)
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3" /> 비공개 (나만 보기)
                      </>
                    )}
                  </button>
                </div>

                <textarea
                  rows={4}
                  value={meditationText}
                  onChange={(e) => setMeditationText(e.target.value)}
                  placeholder="오늘 말씀을 통해 주님이 주신 마음과 결단을 자유롭게 기록해 보세요..."
                  className="w-full p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E5DFD3] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C59B48]/40 resize-none"
                />

                <button
                  type="submit"
                  disabled={submittingPost}
                  className="w-full py-3 rounded-2xl bg-[#2C2A29] hover:bg-[#3F3C3A] text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-60"
                >
                  <Send className="w-4 h-4 text-[#E2C27A]" />
                  {submittingPost ? '올리는 중...' : '오늘의 묵상 올리기'}
                </button>
              </form>
            </div>
          )}

          {/* =======================================================
              TAB 2: 속교회 나눔방 (필터 + 공감 버튼)
             ======================================================= */}
          {activeTab === 'cell' && (
            <div className="space-y-4">
              {/* 속교회 필터 바 */}
              <div className="bg-white rounded-2xl p-3 border border-[#ECE6DA] shadow-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-[#C59B48] shrink-0" />
                <select
                  value={boardCellFilter}
                  onChange={(e) => setBoardCellFilter(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E2DCCE] text-xs font-semibold text-[#2C2A29] focus:outline-none"
                >
                  <option value="ALL">전체 교회 나눔 보기</option>
                  {CELL_GROUPS.filter((c) => c.id !== 'pastor').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.id === userProfile?.cellId ? '(내 속교회)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {filteredPublicPosts.length === 0 ? (
                <div className="bg-white rounded-3xl py-14 px-6 text-center border border-[#ECE6DA]">
                  <Heart className="w-10 h-10 text-[#DFD9CC] mx-auto mb-2" />
                  <p className="text-sm font-semibold text-[#5A544C]">
                    아직 올라온 묵상 나눔이 없습니다.
                  </p>
                  <p className="text-xs text-[#8C857B] mt-1">
                    오늘의 첫 은혜를 나누는 주인공이 되어보세요!
                  </p>
                </div>
              ) : (
                filteredPublicPosts.map((post) => {
                  const userReacts = myReactions[post.id] || [];
                  return (
                    <article
                      key={post.id}
                      className="bg-white rounded-3xl p-5 border border-[#ECE6DA] shadow-sm space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-[#C59B48]/15 text-[#9A7123] flex items-center justify-center font-bold text-sm">
                            {post.userName?.slice(0, 1) || '성'}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-bold text-[#2C2A29]">{post.userName}</span>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#F3EFE6] text-[#6B655E]">
                                {post.cellName}
                              </span>
                            </div>
                            <p className="text-[10px] text-[#8C857B]">{post.date}</p>
                          </div>
                        </div>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteMeditation(post.id)}
                            title="관리자 권한으로 글 삭제"
                            className="p-2 rounded-xl text-[#9A9389] hover:bg-red-50 hover:text-red-600 transition shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <p className="text-sm text-[#3A3734] leading-relaxed whitespace-pre-wrap">
                        {post.content}
                      </p>

                      {/* 공감 버튼 4종 (아멘, 은혜, 감사, 찬양) */}
                      <div className="pt-2 border-t border-[#F2EDE3] grid grid-cols-4 gap-1.5">
                        <button
                          onClick={() => handleReaction(post.id, 'amen')}
                          className={`py-2 px-1 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 transition ${
                            userReacts.includes('amen')
                              ? 'bg-[#C59B48] text-white'
                              : 'bg-[#FAF8F5] text-[#5A544C] hover:bg-[#F1EDE4]'
                          }`}
                        >
                          <HandHeart className="w-3.5 h-3.5 shrink-0" />
                          <span>아멘 {post.reactions?.amen || 0}</span>
                        </button>
                        <button
                          onClick={() => handleReaction(post.id, 'grace')}
                          className={`py-2 px-1 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 transition ${
                            userReacts.includes('grace')
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#FAF8F5] text-[#5A544C] hover:bg-[#F1EDE4]'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>은혜 {post.reactions?.grace || 0}</span>
                        </button>
                        <button
                          onClick={() => handleReaction(post.id, 'thanks')}
                          className={`py-2 px-1 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 transition ${
                            userReacts.includes('thanks')
                              ? 'bg-rose-500 text-white'
                              : 'bg-[#FAF8F5] text-[#5A544C] hover:bg-[#F1EDE4]'
                          }`}
                        >
                          <Heart className="w-3.5 h-3.5 shrink-0" />
                          <span>감사 {post.reactions?.thanks || 0}</span>
                        </button>
                        <button
                          onClick={() => handleReaction(post.id, 'praise')}
                          className={`py-2 px-1 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 transition ${
                            userReacts.includes('praise')
                              ? 'bg-indigo-500 text-white'
                              : 'bg-[#FAF8F5] text-[#5A544C] hover:bg-[#F1EDE4]'
                          }`}
                        >
                          <Music className="w-3.5 h-3.5 shrink-0" />
                          <span>찬양 {post.reactions?.praise || 0}</span>
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* =======================================================
              TAB 3: 나의 묵상 & 출석 체크
             ======================================================= */}
          {activeTab === 'my' && (
            <div className="space-y-4">
              {/* 연속 묵상 출석 카드 */}
              <div className="bg-gradient-to-br from-[#2C2A29] to-[#46413B] text-white rounded-3xl p-6 shadow-md">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <p className="text-xs text-[#D5CEC2]">나의 연속 묵상 출석</p>
                    <h2 className="text-2xl font-bold mt-1 flex items-center gap-2">
                      <Flame className="w-6 h-6 text-[#E2C27A] fill-[#E2C27A]" />
                      {userProfile?.streakCount || 0}일 연속 묵상 중
                    </h2>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center">
                    <User className="w-5 h-5 text-[#E2C27A]" />
                  </div>
                </div>

                {/* 최근 7일 출석 도장 */}
                <div className="grid grid-cols-7 gap-2 text-center">
                  {recentSevenDays.map((d) => (
                    <div key={d.date} className="space-y-1.5">
                      <div
                        className={`w-9 h-9 mx-auto rounded-full flex items-center justify-center text-xs font-bold border ${
                          d.completed
                            ? 'bg-[#C59B48] border-[#E2C27A] text-white'
                            : d.isToday
                            ? 'border-white/50 text-white bg-white/10'
                            : 'border-white/15 text-white/40'
                        }`}
                      >
                        {d.completed ? <CheckCircle2 className="w-4 h-4" /> : d.dayNum}
                      </div>
                      <span className="text-[10px] text-[#C9C1B4] block">
                        {d.isToday ? '오늘' : `${d.dayNum}일`}
                      </span>
                    </div>
                  ))}
                </div>

                {/* 전체 달력 보기 토글 버튼 */}
                <button
                  type="button"
                  onClick={() => setShowCalendar((prev) => !prev)}
                  className="w-full mt-5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-[#F2EDE3] flex items-center justify-center gap-2 transition"
                >
                  <CalendarIcon className="w-4 h-4 text-[#E2C27A]" />
                  {showCalendar ? '묵상 달력 접기' : '전체 묵상 달력 보기'}
                </button>
              </div>

              {/* 펼쳐지는 전체 묵상 달력 */}
              {showCalendar && (
                <div className="bg-white rounded-3xl p-5 border border-[#ECE6DA] shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleShiftCalendarMonth(-1)}
                      className="p-2 rounded-xl hover:bg-[#F5F2EC] text-[#5A544C]"
                      aria-label="이전 달"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <h3 className="text-sm font-bold text-[#2C2A29]">
                      {calendarMonth.year}년 {calendarMonth.month}월
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleShiftCalendarMonth(1)}
                      className="p-2 rounded-xl hover:bg-[#F5F2EC] text-[#5A544C]"
                      aria-label="다음 달"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 요일 헤더 */}
                  <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-[#8C857B]">
                    {['일', '월', '화', '수', '목', '금', '토'].map((w, idx) => (
                      <div
                        key={w}
                        className={idx === 0 ? 'text-rose-500' : idx === 6 ? 'text-blue-500' : ''}
                      >
                        {w}
                      </div>
                    ))}
                  </div>

                  {/* 날짜 그리드 */}
                  <div className="grid grid-cols-7 gap-y-2 text-center">
                    {calendarDays.map((cell, idx) => {
                      if (!cell) {
                        return <div key={`empty-${idx}`} />;
                      }
                      return (
                        <div key={cell.dateStr} className="flex flex-col items-center justify-center">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold relative transition ${
                              cell.completed
                                ? 'bg-[#C59B48] text-white shadow-sm'
                                : cell.isToday
                                ? 'border-2 border-[#C59B48] text-[#2C2A29]'
                                : 'text-[#5A544C]'
                            }`}
                          >
                            {cell.day}
                          </div>
                          {cell.completed && (
                            <span className="w-1 h-1 rounded-full bg-[#C59B48] mt-1" />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-[#F2EDE3] flex items-center justify-between text-[11px] text-[#7A736A]">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#C59B48] inline-block" />
                      묵상 완료한 날
                    </span>
                    <span className="font-semibold text-[#2C2A29]">
                      이번 달 {calendarDays.filter((c) => c?.completed).length}일 묵상
                    </span>
                  </div>
                </div>
              )}

              {/* 내 묵상 일기 목록 */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[#2C2A29] px-1">
                  내가 작성한 묵상 ({myMeditations.length})
                </h3>
                {myMeditations.length === 0 ? (
                  <div className="bg-white rounded-3xl py-10 px-6 text-center border border-[#ECE6DA]">
                    <p className="text-xs text-[#8C857B]">
                      작성한 묵상 기록이 아직 없습니다. 오늘의 묵상을 기록해 보세요!
                    </p>
                  </div>
                ) : (
                  myMeditations.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl p-4 border border-[#ECE6DA] shadow-sm space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#5A544C]">{item.date}</span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            item.isPublic
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {item.isPublic ? (
                            <>
                              <Globe className="w-2.5 h-2.5" /> 공개
                            </>
                          ) : (
                            <>
                              <Lock className="w-2.5 h-2.5" /> 비공개
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-sm text-[#3A3734] leading-relaxed whitespace-pre-wrap">
                        {item.content}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {/* 회원 탈퇴 버튼 (클릭 시 경고창 표시) */}
              <div className="pt-4 border-t border-[#EAE4D8] text-center">
                <button
                  type="button"
                  onClick={() => setShowWithdrawModal(true)}
                  className="text-xs font-medium text-[#9A9389] hover:text-red-600 underline underline-offset-4 transition"
                >
                  회원 탈퇴
                </button>
              </div>
            </div>
          )}

          {/* =======================================================
              TAB 4: 관리자 (영상·권한 관리 / 성도 명단 / 관리자 명단)
             ======================================================= */}
          {activeTab === 'admin' && isAdmin && (
            <div className="space-y-4">
              {/* 관리자 하위 메뉴 전환 */}
              <div className="flex bg-[#EFECE6] p-1 rounded-2xl gap-1">
                <button
                  type="button"
                  onClick={() => setAdminSubTab('devotion')}
                  className={`flex-1 py-2 text-[11px] font-bold rounded-xl transition ${
                    adminSubTab === 'devotion'
                      ? 'bg-white text-[#2C2A29] shadow-sm'
                      : 'text-[#7A736A]'
                  }`}
                >
                  영상 관리
                </button>
                <button
                  type="button"
                  onClick={() => setAdminSubTab('members')}
                  className={`flex-1 py-2 text-[11px] font-bold rounded-xl transition flex items-center justify-center gap-1 ${
                    adminSubTab === 'members'
                      ? 'bg-white text-[#2C2A29] shadow-sm'
                      : 'text-[#7A736A]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  성도 ({memberList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAdminSubTab('admins')}
                  className={`flex-1 py-2 text-[11px] font-bold rounded-xl transition flex items-center justify-center gap-1 ${
                    adminSubTab === 'admins'
                      ? 'bg-white text-[#2C2A29] shadow-sm'
                      : 'text-[#7A736A]'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  관리자 ({adminEmails.length})
                </button>
              </div>

              {adminSubTab === 'devotion' && (
                <>
                  <form
                    onSubmit={handleSaveDevotion}
                    className="bg-white rounded-3xl p-5 border border-[#ECE6DA] shadow-sm space-y-4"
                  >
                    <h2 className="text-base font-bold text-[#2C2A29] flex items-center gap-2">
                      <Plus className="w-5 h-5 text-[#C59B48]" />
                      묵상 영상 예약 등록
                    </h2>
                    <div>
                      <label className="block text-xs font-semibold text-[#5A544C] mb-1.5">공개 날짜 (새벽 6시 오픈)</label>
                      <input
                        type="date"
                        value={adminDate}
                        onChange={(e) => setAdminDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E2DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#C59B48]/40"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5A544C] mb-1.5">유튜브 영상 주소</label>
                      <input
                        type="url"
                        value={adminYoutubeUrl}
                        onChange={(e) => setAdminYoutubeUrl(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-[#E2DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#C59B48]/40"
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submittingAdmin}
                      className="w-full py-3 rounded-2xl bg-[#C59B48] hover:bg-[#B2893B] text-white font-semibold text-sm transition shadow-sm disabled:opacity-60"
                    >
                      {submittingAdmin ? '등록 중...' : '영상 예약 등록하기'}
                    </button>
                  </form>

                  <div className="bg-white rounded-3xl p-5 border border-[#ECE6DA] shadow-sm space-y-3">
                    <h3 className="text-sm font-bold text-[#2C2A29]">등록된 묵상 영상 목록</h3>
                    {Object.keys(devotions).length === 0 ? (
                      <p className="text-xs text-[#8C857B]">등록된 영상이 없습니다.</p>
                    ) : (
                      Object.values(devotions)
                        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                        .map((dev) => (
                          <div
                            key={dev.date}
                            className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF8F5] border border-[#ECE6DA]"
                          >
                            <div className="min-w-0 pr-2">
                              <p className="text-xs font-bold text-[#C59B48]">{dev.date}</p>
                              <p className="text-xs font-medium text-[#2C2A29] truncate">{dev.title}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteDevotion(dev.date)}
                              className="p-2 rounded-xl text-[#9A9389] hover:bg-red-50 hover:text-red-600 transition shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))
                    )}
                  </div>
                </>
              )}

              {adminSubTab === 'members' && (
                <div className="bg-white rounded-3xl p-5 border border-[#ECE6DA] shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#2C2A29] flex items-center gap-2">
                      <Users className="w-5 h-5 text-[#C59B48]" />
                      가입 성도 명단
                    </h2>
                    <span className="text-xs font-semibold text-[#C59B48] bg-[#C59B48]/10 px-2.5 py-1 rounded-full">
                      총 {filteredMembers.length}명
                    </span>
                  </div>

                  {/* 검색 바 */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#9A9389] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="이름, 속교회, 이메일 검색..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E2DCCE] text-xs focus:outline-none focus:ring-2 focus:ring-[#C59B48]/40"
                    />
                  </div>

                  {filteredMembers.length === 0 ? (
                    <p className="text-xs text-[#8C857B] text-center py-6">
                      표시할 성도 명단이 없습니다.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {filteredMembers.map((member) => {
                        const isSuperAdmin =
                          (member.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
                        return (
                          <div
                            key={member.id}
                            className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF8F5] border border-[#ECE6DA] gap-2"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-sm font-bold text-[#2C2A29]">
                                  {member.name || '이름 없음'}
                                </span>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EAE4D8] text-[#5A544C]">
                                  {member.cellName || '미지정'}
                                </span>
                                {isSuperAdmin && (
                                  <span className="text-[10px] font-bold text-[#C59B48]">
                                    최고 관리자
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#7A736A] truncate mt-0.5">
                                {member.email || '이메일 정보 없음'}
                              </p>
                            </div>
                            {!isSuperAdmin && (
                              <button
                                type="button"
                                onClick={() => setMemberToDelete(member)}
                                title="성도 명단 및 묵상 삭제"
                                className="p-2 rounded-xl text-[#9A9389] hover:bg-red-50 hover:text-red-600 transition shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {adminSubTab === 'admins' && (
                <div className="bg-white rounded-3xl p-5 border border-[#ECE6DA] shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#2C2A29] flex items-center gap-2">
                      <Shield className="w-5 h-5 text-[#C59B48]" />
                      관리자 명단
                    </h2>
                    <span className="text-xs font-semibold text-[#C59B48] bg-[#C59B48]/10 px-2.5 py-1 rounded-full">
                      총 {adminDetailsList.length}명
                    </span>
                  </div>

                  {/* 새 관리자 임명 폼 */}
                  <form onSubmit={handleAddAdminEmail} className="flex gap-2">
                    <input
                      type="email"
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      placeholder="관리자로 추가할 이메일 입력"
                      className="flex-1 px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#E2DCCE] text-xs focus:outline-none focus:ring-2 focus:ring-[#C59B48]/40"
                      required
                    />
                    <button
                      type="submit"
                      disabled={submittingAdminRole}
                      className="px-4 py-2 rounded-xl bg-[#2C2A29] text-white text-xs font-semibold hover:bg-[#3F3C3A] transition shrink-0 disabled:opacity-60"
                    >
                      임명
                    </button>
                  </form>

                  {/* 현재 임명된 관리자 목록 */}
                  <div className="space-y-2">
                    {adminDetailsList.map((adminItem) => (
                      <div
                        key={adminItem.email}
                        className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF8F5] border border-[#ECE6DA] gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-bold text-[#2C2A29]">
                              {adminItem.name}
                            </span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EAE4D8] text-[#5A544C]">
                              {adminItem.cellName}
                            </span>
                            {adminItem.isSuperAdmin && (
                              <span className="text-[10px] font-bold text-[#C59B48]">
                                최고 관리자
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#7A736A] truncate mt-0.5">
                            {adminItem.email}
                          </p>
                        </div>
                        {!adminItem.isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => handleRemoveAdminEmail(adminItem.email)}
                            title="관리자 권한 삭제"
                            className="p-2 rounded-xl text-[#9A9389] hover:bg-red-50 hover:text-red-600 transition shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white/95 backdrop-blur-md border-t border-[#E8E2D6] px-2 py-2 flex items-center justify-around z-30">
          {[
            { id: 'today', label: '오늘의 묵상', icon: BookOpen },
            { id: 'cell', label: '속교회 나눔', icon: Users },
            { id: 'my', label: '나의 묵상', icon: CalendarIcon },
            ...(isAdmin ? [{ id: 'admin', label: '관리자', icon: Settings }] : [])
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-2xl transition ${
                  active ? 'text-[#C59B48]' : 'text-[#8C857B] hover:text-[#2C2A29]'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : ''}`} />
                <span className={`text-[10px] ${active ? 'font-bold' : 'font-medium'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* 회원 탈퇴 확인 경고 모달 */}
        {showWithdrawModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-[#ECE6DA] space-y-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-[#2C2A29]">정말 탈퇴하시겠습니까?</h3>
                <p className="text-xs text-[#6B655E] leading-relaxed">
                  탈퇴하시면 작성하신 모든 묵상 기록과<br />
                  연속 출석 정보가 <strong className="text-red-600">영구 삭제되며 복구할 수 없습니다.</strong>
                </p>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowWithdrawModal(false)}
                  disabled={withdrawing}
                  className="flex-1 py-2.5 rounded-xl bg-[#F3EFE6] hover:bg-[#E7E1D4] text-[#2C2A29] text-xs font-semibold transition"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleWithdrawAccount}
                  disabled={withdrawing}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition disabled:opacity-60"
                >
                  {withdrawing ? '처리 중...' : '탈퇴하기'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 관리자: 성도 삭제 확인 경고 모달 */}
        {memberToDelete && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-[#ECE6DA] space-y-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-[#2C2A29]">성도 명단 삭제</h3>
                <p className="text-xs text-[#6B655E] leading-relaxed">
                  <strong>{memberToDelete.name}</strong> ({memberToDelete.cellName}) 님을 명단에서 삭제하고,<br />
                  작성하신 모든 묵상 기록도 함께 <strong className="text-red-600">영구 삭제</strong>할까요?
                </p>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setMemberToDelete(null)}
                  disabled={deletingMember}
                  className="flex-1 py-2.5 rounded-xl bg-[#F3EFE6] hover:bg-[#E7E1D4] text-[#2C2A29] text-xs font-semibold transition"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleAdminDeleteMember}
                  disabled={deletingMember}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition disabled:opacity-60"
                >
                  {deletingMember ? '삭제 중...' : '삭제하기'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
