import React, { useState, useMemo, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import {
  BookOpen,
  Users,
  Calendar,
  Settings,
  Trash2,
  Heart,
  Plus,
  AlertTriangle,
  LogOut,
  Video,
  X,
  ChevronLeft,
  ChevronRight,
  Flame,
  Sparkles,
  Music,
  HandHeart,
  Search,
  Pencil,
  Check,
  Send,
  Globe,
  Lock,
  Award,
  CheckCircle2,
  UserCog,
  Download,
  Camera,
} from 'lucide-react';

// Firebase 초기화 (미리보기 환경변수 우선, 없으면 본인의 Firebase 프로젝트 설정 값 사용)
const defaultFirebaseConfig = {
  apiKey: "AIzaSyD9R9FSo6RYXlEFUw1X6Q-nyk1dZgstNNY",
  authDomain: "contemplation-575f9.firebaseapp.com",
  projectId: "contemplation-575f9",
  storageBucket: "contemplation-575f9.firebasestorage.app",
  messagingSenderId: "354213543051",
  appId: "1:354213543051:web:ea263c507d3f2750f0e88e",
  measurementId: "G-HZZMLZP7E9",
};
const firebaseConfig =
  typeof __firebase_config !== 'undefined' && __firebase_config
    ? JSON.parse(__firebase_config)
    : defaultFirebaseConfig;

const isFirebaseConfigured = Boolean(
  firebaseConfig?.apiKey &&
    firebaseConfig?.projectId &&
    !String(firebaseConfig.apiKey).includes('여기에_')
);

const firebaseApp = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
const auth = firebaseApp ? getAuth(firebaseApp) : null;
const db = firebaseApp ? getFirestore(firebaseApp) : null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

/**
 * 업로드된 이미지를 중앙 정사각형으로 크롭하고
 * 320x320px JPEG(품질 75%) 데이터 URL로 자동 압축합니다.
 */
const compressImageToSquareJpeg = (file, size = 320, quality = 0.75) => {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('이미지 파일만 업로드할 수 있습니다.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          // 중앙 기준 정사각형 영역 계산
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          // 투명 배경(PNG 등) 대비 흰색 배경 채우기
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('이미지를 불러올 수 없습니다.'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error('파일을 읽을 수 없습니다.'));
    reader.readAsDataURL(file);
  });
};

/**
 * 공지사항용 이미지를 비율을 유지한 채 최대 너비 960px 이하의
 * JPEG(품질 75%) 데이터 URL로 자동 압축합니다.
 */
const compressNoticeImage = (file, maxWidth = 960, quality = 0.75) => {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('이미지 파일만 업로드할 수 있습니다.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, maxWidth / img.width);
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('이미지를 불러올 수 없습니다.'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error('파일을 읽을 수 없습니다.'));
    reader.readAsDataURL(file);
  });
};

/**
 * 앱 시작 시 표시되는 '나돌묵' 스플래시 화면 컴포넌트
 */
function NadolmukSplash({ fading }) {
  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center px-6 transition-opacity duration-700 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #472863 0%, #2C1742 52%, #190C28 100%)',
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nanum+Pen+Script&family=Gaegu:wght@400;700&display=swap');
        @keyframes nadol-book-in {
          0% { opacity: 0; transform: translateY(18px) scale(0.94); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes nadol-cross-rise {
          0% { opacity: 0; transform: translateY(68px); }
          20% { opacity: 1; }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes nadol-cross-glow {
          0%, 100% { filter: drop-shadow(0 0 10px rgba(246, 214, 138, 0.55)); }
          50% { filter: drop-shadow(0 0 24px rgba(255, 234, 175, 0.95)); }
        }
        @keyframes nadol-ripple {
          0% { transform: scale(0.5); opacity: 0.85; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        @keyframes nadol-spark-spread {
          0% {
            opacity: 0;
            transform: translate(120px, 120px) scale(0.3);
          }
          30% {
            opacity: 1;
          }
          100% {
            opacity: 0;
            transform: translate(var(--tx), var(--ty)) scale(var(--ts));
          }
        }
        @keyframes nadol-text-in {
          0% { opacity: 0; transform: translateY(12px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes nadol-fade-in {
          0% { opacity: 0; }
          100% { opacity: 1; }
        }
      `}</style>

      <div className="relative w-64 h-64 flex items-center justify-center">
        <div
          className="absolute w-44 h-44 rounded-full pointer-events-none"
          style={{
            background:
              'radial-gradient(circle, rgba(247, 217, 142, 0.32) 0%, rgba(247, 217, 142, 0) 70%)',
            animation: 'nadol-cross-glow 2.2s ease-in-out infinite',
          }}
        />

        <svg
          viewBox="0 0 240 220"
          className="w-60 h-56 relative z-10 overflow-visible"
          aria-label="나돌묵 스플래시 로고"
        >
          <defs>
            <linearGradient id="splashGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF4D0" />
              <stop offset="45%" stopColor="#E9C77B" />
              <stop offset="100%" stopColor="#B88B3B" />
            </linearGradient>
            <linearGradient id="splashPage" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF9EB" />
              <stop offset="100%" stopColor="#E8D2A2" />
            </linearGradient>
            <clipPath id="crossWaterClip">
              <rect x="0" y="-40" width="240" height="170" />
            </clipPath>
            <radialGradient id="radiantLight" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="35%" stopColor="#FFF0B8" stopOpacity="0.9" />
              <stop offset="70%" stopColor="#F5C76B" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#F5C76B" stopOpacity="0" />
            </radialGradient>
          </defs>

          <g style={{ animation: 'nadol-book-in 0.8s ease-out forwards' }}>
            <path
              d="M28 168 L54 114 Q86 105 120 120 Q154 105 186 114 L212 168 Q166 158 120 176 Q74 158 28 168 Z"
              fill="#4B2E66"
              stroke="#C9A255"
              strokeWidth="1.5"
              strokeOpacity="0.6"
            />
            <path
              d="M38 160 L60 112 Q89 102 120 118 L120 166 Q80 148 38 160 Z"
              fill="url(#splashPage)"
            />
            <path
              d="M202 160 L180 112 Q151 102 120 118 L120 166 Q160 148 202 160 Z"
              fill="url(#splashPage)"
            />
            <path d="M120 118 L120 168" stroke="#C9A563" strokeWidth="1.5" />
            <path
              d="M36 162 Q78 150 120 168 Q162 150 204 162 L202 166 Q162 154 120 172 Q78 154 38 166 Z"
              fill="#D4B77A"
            />
          </g>

          <g transform="translate(120, 128)">
            <ellipse
              cx="0"
              cy="0"
              rx="34"
              ry="10"
              fill="none"
              stroke="#FFE7A3"
              strokeWidth="1.6"
              style={{ animation: 'nadol-ripple 2.4s ease-out 1.0s infinite' }}
            />
            <ellipse
              cx="0"
              cy="0"
              rx="22"
              ry="6.5"
              fill="none"
              stroke="#F6D68A"
              strokeWidth="1.4"
              style={{ animation: 'nadol-ripple 2.4s ease-out 1.6s infinite' }}
            />
          </g>

          {[
            { tx: 46, ty: 44, s: 1.05, ts: 1.2, d: '1.8s' },
            { tx: 194, ty: 38, s: 1.15, ts: 1.25, d: '1.95s' },
            { tx: 210, ty: 88, s: 0.9, ts: 1.05, d: '2.2s' },
            { tx: 30, ty: 92, s: 0.85, ts: 1.0, d: '2.35s' },
            { tx: 76, ty: 12, s: 1.1, ts: 1.15, d: '1.9s' },
            { tx: 164, ty: 8, s: 1.15, ts: 1.2, d: '2.05s' },
            { tx: 120, ty: -6, s: 1.25, ts: 1.3, d: '1.85s' },
            { tx: 64, ty: 72, s: 0.8, ts: 0.95, d: '2.25s' },
            { tx: 176, ty: 66, s: 0.9, ts: 1.05, d: '2.45s' },
            { tx: 96, ty: 34, s: 0.75, ts: 0.9, d: '2.0s' },
            { tx: 146, ty: 28, s: 0.8, ts: 0.95, d: '2.3s' },
            { tx: 52, ty: 118, s: 0.7, ts: 0.85, d: '2.55s' },
            { tx: 188, ty: 114, s: 0.75, ts: 0.9, d: '2.65s' },
          ].map((light, idx) => (
            <g
              key={idx}
              style={{
                opacity: 0,
                transform: 'translate(120px, 120px) scale(0.3)',
                '--tx': `${light.tx}px`,
                '--ty': `${light.ty}px`,
                '--ts': light.ts,
                animation: `nadol-spark-spread 2.1s ease-out ${light.d} infinite`,
              }}
            >
              <g transform={`scale(${light.s})`}>
                <circle cx="0" cy="0" r="6" fill="url(#radiantLight)" />
                <path
                  d="M0 -8 L2.3 -2.5 L8 -2 L3.7 1.8 L5 7.5 L0 4.3 L-5 7.5 L-3.7 1.8 L-8 -2 L-2.3 -2.5 Z"
                  fill="#FFF8DF"
                />
              </g>
            </g>
          ))}

          <g clipPath="url(#crossWaterClip)">
            <g
              style={{
                opacity: 0,
                animation:
                  'nadol-cross-rise 1.4s cubic-bezier(0.25, 0.1, 0.25, 1) 1.1s forwards, nadol-cross-glow 2.2s ease-in-out 2.5s infinite',
              }}
            >
              <path
                d="M111 16 H129 V50 H164 V68 H129 V142 H111 V68 H76 V50 H111 Z"
                fill="url(#splashGold)"
              />
            </g>
          </g>
        </svg>
      </div>

      <div
        className="text-center -mt-10 space-y-1.5 relative z-20"
        style={{ animation: 'nadol-text-in 0.8s ease-out 0.6s both' }}
      >
        <h1
          className="text-5xl font-bold tracking-[0.12em] pl-[0.12em]"
          style={{
            background: 'linear-gradient(180deg, #FFF3CC 0%, #D9B362 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            fontFamily: 'serif',
          }}
        >
          나돌묵
        </h1>
        <p className="text-[15px] font-medium tracking-[0.18em] pl-[0.18em] text-[#E6CFA0]">
          나를 돌아보는 묵상
        </p>
        <p
          className="pt-2 text-[22px] sm:text-[24px] leading-snug font-normal tracking-[0.01em] whitespace-nowrap text-[#E6CFA0]"
          style={{
            fontFamily: "'Nanum Pen Script', 'Gaegu', cursive",
            animation: 'nadol-fade-in 1.2s ease-in-out 1.2s both',
          }}
        >
          말씀으로 성찰하는 삶 함께 나누는 은혜
        </p>
      </div>
    </div>
  );
}

/**
 * 한소망교회 심볼 인라인 SVG 로고 컴포넌트
 */
function ChurchLogo({ className = 'w-7 h-7' }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="한소망교회 로고"
    >
      <defs>
        <linearGradient id="hsBlueGrad" x1="15" y1="20" x2="85" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#00A3E0" />
          <stop offset="55%" stopColor="#007AC2" />
          <stop offset="100%" stopColor="#006BB3" />
        </linearGradient>
        <linearGradient id="hsOrangeGrad" x1="42" y1="2" x2="42" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F26F1A" />
          <stop offset="100%" stopColor="#E05A0B" />
        </linearGradient>
      </defs>
      <path
        d="M36 25C20 31 12 46 13 62C15 80 31 94 51 94C72 94 88 79 88 57C88 43 81 31 70 24C67 28 65 37 64 51C63 63 61 68 56 70L34 73C38 66 40 55 38 41C37 33 36 28 36 25Z"
        fill="url(#hsBlueGrad)"
      />
      <path
        d="M31 77C43 75 54 74 62 72C66 67 68 55 69 40C69 32 71 25 75 21"
        stroke="#0082C8"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M33 74C44 72 53 71 60 69C63 65 65 53 66 38C66 30 68 23 72 19"
        stroke="#009BE0"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M69 30C77 35 83 45 84 56"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M68 37C75 41 80 49 81 58"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M15 44C12 52 11 60 13 67"
        stroke="#008AD0"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M42.5 3L44.2 15.8L57 17.5L44.2 19.2L42.5 47L40.8 19.2L28 17.5L40.8 15.8L42.5 3Z"
        fill="url(#hsOrangeGrad)"
      />
    </svg>
  );
}

// 소속 속교회 목록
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
  { id: 'visitor', name: '출석 교인' },
  { id: 'pastor', name: '교역자' },
  { id: 'elected', name: '피택자' },
];

const SUPER_ADMIN_ID = 'holylion';

const DEFAULT_NOTICES = [
  {
    id: 'default-notice-1',
    title: '[안내] 나돌묵(나를 돌아보는 묵상) 앱 사용 방법',
    content:
      '1. 오늘의 묵상: 매일 오전 6시에 새로운 말씀 영상이 열립니다. 영상을 시청한 뒤 아래 입력란에 묵상을 기록해 보세요.\n2. 속교회 나눔: 다른 성도님들이 공개로 올린 묵상을 읽고 공감 버튼을 누르며 함께 은혜를 나눌 수 있습니다.\n3. 나의 묵상: 내가 작성한 모든 묵상과 이번 달 출석 현황, 묵상 달력을 한눈에 볼 수 있습니다.',
    date: '2026-12-24',
    authorName: '한소망교회',
    createdAt: 1007,
  },
  {
    id: 'default-notice-2',
    title: '[안내] 묵상 쓰기 및 공개·비공개 설정 (비공개는 관리자도 볼 수 없음)',
    content:
      '• 묵상은 하루에 1회 작성할 수 있으며, 작성한 뒤에도 [나의 묵상] 또는 [속교회 나눔] 탭에서 언제든지 수정·삭제할 수 있습니다.\n• 공개(속교회 나눔): 같은 교회 성도님들과 묵상 나눔을 함께 볼 수 있습니다.\n• 비공개(나만 보기): 오직 본인만 볼 수 있는 개인 묵상 일기입니다. 관리자라도 비공개 묵상의 내용은 절대 볼 수 없으니 안심하고 기록해 보세요.',
    date: '2026-12-24',
    authorName: '한소망교회',
    createdAt: 1006,
  },
  {
    id: 'default-notice-3',
    title: '[안내] 속교회 나눔과 공감 버튼 사용 방법',
    content:
      '• [속교회 나눔] 탭 상단에서 날짜를 좌우 화살표나 달력으로 옮겨 지난 날짜의 묵상 나눔도 볼 수 있습니다.\n• [전체 교회 나눔 보기] 메뉴를 눌러 원하는 속교회나 부서의 묵상만 모아 볼 수 있습니다.\n• 각 묵상 아래의 [아멘 / 은혜 / 감사 / 찬양] 공감 버튼을 눌러 성도님들의 나눔에 마음을 더해 주세요. (한 묵상당 각 버튼 1회, 다시 누르면 취소됩니다.)',
    date: '2026-12-24',
    authorName: '한소망교회',
    createdAt: 1005,
  },
  {
    id: 'default-notice-4',
    title: '[안내] 나의 묵상 활용 방법 (출석·달력·수정)',
    content:
      '• 상단의 다크 카드에서 이번 달 총 묵상 일수와 최근 7일간의 출석 여부를 바로 확인할 수 있습니다.\n• [묵상 달력 펼치기]를 누르면 묵상을 완료한 날에 황금 점과 표시가 나타나며, 특정 날짜를 누르면 그날 작성한 묵상만 모아 볼 수 있습니다.\n• 내가 쓴 묵상의 연필 아이콘(수정)과 휴지통 아이콘(삭제)으로 내용을 손쉽게 관리할 수 있습니다.',
    date: '2026-12-24',
    authorName: '한소망교회',
    createdAt: 1004,
  },
  {
    id: 'default-notice-5',
    title: '[안내] 내 정보 변경 및 비밀번호 수정 방법',
    content:
      '• 화면 오른쪽 상단의 [내 정보 관리] 아이콘을 누르면 이름, 아이디, 소속 속교회, 프로필 사진, 비밀번호를 바로 변경할 수 있습니다.\n• 비밀번호는 변경하고 싶을 때에만 새 비밀번호(4자리 이상)와 확인을 입력해 주세요.\n• 회원 탈퇴가 필요한 경우 [나의 묵상] 탭 맨 아래의 [회원 탈퇴] 버튼을 이용하실 수 있습니다. (탈퇴 시 기존 묵상 기록은 영구 삭제됩니다.)',
    date: '2026-12-24',
    authorName: '한소망교회',
    createdAt: 1003,
  },
  {
    id: 'default-notice-6',
    title: '[안내] 앱 주소 공유 및 스마트폰 홈 화면 추가 방법',
    content:
      '• 화면 오른쪽 상단의 [공유하기] 버튼을 누르면 가족이나 속교회 지체들에게 앱 주소를 바로 공유할 수 있습니다. (PC에서는 주소가 복사됩니다.)\n• 아이폰(사파리): 하단 공유 버튼[↑] → [홈 화면에 추가]\n• 안드로이드(크롬): 우측 상단 점 3개(⋮) → [홈 화면에 추가]\n• 삼성 인터넷: 하단 메뉴(≡) 또는 점 3개(⋮) → [현재 페이지 추가] → [홈 화면]',
    date: '2026-12-24',
    authorName: '한소망교회',
    createdAt: 1002,
  },
  {
    id: 'default-notice-7',
    title: '[안내] 매일 오전 6시 새 말씀 영상 오픈 안내',
    content:
      '• 나돌묵의 말씀 영상은 매일 오전 6시에 자동으로 열립니다.\n• 오전 6시 이전에는 이전에 오픈된 가장 최근 영상이 먼저 보이며, 6시가 지나면 새 말씀 영상으로 자동 전환됩니다.\n• 영상 썸네일을 누르면 유튜브로 이동해 시청하실 수 있으며, 주일에는 주일 설교 말씀으로 묵상을 나눕니다.',
    date: '2026-12-24',
    authorName: '한소망교회',
    createdAt: 1001,
  },
];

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

const formatKoreanDate = (dateStr) => {
  const dt = new Date(`${dateStr}T00:00:00`);
  const dayNames = ['주일', '월', '화', '수', '목', '금', '토'];
  return `${dt.getFullYear()}년 ${dt.getMonth() + 1}월 ${dt.getDate()}일 (${dayNames[dt.getDay()]})`;
};

const extractYoutubeId = (url) => {
  if (!url) return '';
  const trimmed = url.trim();
  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/live\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube-nocookie\.com\/embed\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match && match[1]) {
      return match[1];
    }
  }
  return '';
};

const toYoutubeWatchUrl = (url) => {
  const id = extractYoutubeId(url);
  if (id) {
    return `https://www.youtube.com/watch?v=${id}`;
  }
  return url || '';
};

const fetchYoutubeTitle = async (url) => {
  const watchUrl = toYoutubeWatchUrl(url);
  if (!watchUrl) return '';
  try {
    const res = await fetch(
      `https://noembed.com/embed?url=${encodeURIComponent(watchUrl)}`
    );
    if (!res.ok) return '';
    const data = await res.json();
    return data.title || '';
  } catch {
    return '';
  }
};

const REACTION_BUTTONS = [
  {
    key: 'amen',
    label: '아멘',
    icon: HandHeart,
    activeClass: 'bg-[#C49A45] text-white border-[#C49A45] shadow-sm',
  },
  {
    key: 'grace',
    label: '은혜',
    icon: Sparkles,
    activeClass: 'bg-[#059669] text-white border-[#059669] shadow-sm',
  },
  {
    key: 'thanks',
    label: '감사',
    icon: Heart,
    activeClass: 'bg-[#F43F5E] text-white border-[#F43F5E] shadow-sm',
  },
  {
    key: 'praise',
    label: '찬양',
    icon: Music,
    activeClass: 'bg-[#4F46E5] text-white border-[#4F46E5] shadow-sm',
  },
];

const renderIcon = (IconOrElement, className) => {
  if (!IconOrElement) return null;
  if (React.isValidElement(IconOrElement)) {
    return React.cloneElement(IconOrElement, { className });
  }
  const IconComp = IconOrElement;
  return <IconComp className={className} />;
};

export default function App() {
  const todayStr = getTodayStr();

  useEffect(() => {
    document.title = '나돌묵';

    const setMetaTag = (name, content) => {
      let meta = document.querySelector(`meta[name="${name}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', name);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };

    setMetaTag('application-name', '나돌묵');
    setMetaTag('apple-mobile-web-app-title', '나돌묵');

    const manifestObj = {
      name: '나돌묵',
      short_name: '나돌묵',
      start_url: '/',
      display: 'standalone',
      background_color: '#2C1742',
      theme_color: '#2C1742',
    };
    const manifestBlob = new Blob([JSON.stringify(manifestObj)], {
      type: 'application/json',
    });
    const manifestUrl = URL.createObjectURL(manifestBlob);
    let link = document.querySelector('link[rel="manifest"]');
    const isCreated = !link;
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'manifest');
      document.head.appendChild(link);
    }
    link.setAttribute('href', manifestUrl);

    return () => {
      URL.revokeObjectURL(manifestUrl);
      if (isCreated && link.parentNode) {
        link.parentNode.removeChild(link);
      }
    };
  }, []);

  const [showSplash, setShowSplash] = useState(true);
  const [splashFading, setSplashFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setSplashFading(true), 3600);
    const hideTimer = setTimeout(() => setShowSplash(false), 4300);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  const [firebaseUser, setFirebaseUser] = useState(null);
  const [authError, setAuthError] = useState('');

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('nadolmuk_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({
    name: '',
    birthDate: '',
    userIdInput: '',
    email: '',
    password: '',
    passwordConfirm: '',
    cellGroup: 'cell-1',
    photoUrl: '',
  });
  const [idCheckStatus, setIdCheckStatus] = useState(null);
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);

  const [activeTab, setActiveTab] = useState('today');
  const [adminSubTab, setAdminSubTab] = useState('videos');
  const [statsMode, setStatsMode] = useState('daily');
  const [statsDate, setStatsDate] = useState(todayStr);
  const [statsMonth, setStatsMonth] = useState(todayStr.slice(0, 7));
  const [selectedStatsCell, setSelectedStatsCell] = useState(null);
  const [highlightedLineCell, setHighlightedLineCell] = useState(null);
  const [personalSearch, setPersonalSearch] = useState('');
  const [personalSortMode, setPersonalSortMode] = useState('name');
  const [selectedPersonalUserId, setSelectedPersonalUserId] = useState(null);
  const [exportStartDate, setExportStartDate] = useState(`${todayStr.slice(0, 7)}-01`);
  const [exportEndDate, setExportEndDate] = useState(todayStr);

  // 데이터 상태 (Firestore 실시간 연동)
  const [members, setMembers] = useState([]);
  const [membersLoaded, setMembersLoaded] = useState(false);
  const [adminEmails, setAdminEmails] = useState([SUPER_ADMIN_ID]);
  const [devotions, setDevotions] = useState([]);
  const [meditations, setMeditations] = useState([]);
  const [visits, setVisits] = useState([]);
  const [notices, setNotices] = useState(DEFAULT_NOTICES);
  const [showNotices, setShowNotices] = useState(false);
  const [expandedNoticeId, setExpandedNoticeId] = useState(null);
  const [newNotice, setNewNotice] = useState({ title: '', content: '', imageUrl: '' });
  const [editingNoticeId, setEditingNoticeId] = useState(null);
  const [editingNoticeForm, setEditingNoticeForm] = useState({ title: '', content: '', imageUrl: '' });
  const [isCompressingNoticeImage, setIsCompressingNoticeImage] = useState(false);
  const [noticePage, setNoticePage] = useState(1);
  const [adminNoticePage, setAdminNoticePage] = useState(1);
  const NOTICES_PER_PAGE = 5;

  // 프로필 사진 확대 보기 팝업 상태
  const [popupPhoto, setPopupPhoto] = useState(null); // { url, name }

  useEffect(() => {
    if (!auth) {
      setAuthError('Firebase 설정이 연결되지 않았습니다.');
      return;
    }
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
        setAuthError('');
      } catch (err) {
        console.error('Auth error:', err);
        setAuthError(err?.code || err?.message || 'Firebase 인증 오류');
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      if (u) setAuthError('');
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!firebaseUser || !db) return;

    const membersRef = collection(db, 'artifacts', appId, 'public', 'data', 'members');
    const adminsRef = collection(db, 'artifacts', appId, 'public', 'data', 'admins');
    const devotionsRef = collection(db, 'artifacts', appId, 'public', 'data', 'devotions');
    const meditationsRef = collection(db, 'artifacts', appId, 'public', 'data', 'meditations');
    const visitsRef = collection(db, 'artifacts', appId, 'public', 'data', 'visits');
    const noticesRef = collection(db, 'artifacts', appId, 'public', 'data', 'notices');

    const unsubMembers = onSnapshot(
      membersRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ ...d.data(), uid: d.id }));
        setMembers(list);
        setMembersLoaded(true);
      },
      (err) => console.error('members snapshot error:', err)
    );

    const unsubAdmins = onSnapshot(
      adminsRef,
      (snap) => {
        const list = snap.docs.map((d) => d.data().email).filter(Boolean);
        if (!list.includes(SUPER_ADMIN_ID)) {
          list.unshift(SUPER_ADMIN_ID);
        }
        setAdminEmails(Array.from(new Set(list)));
      },
      (err) => console.error('admins snapshot error:', err)
    );

    const unsubDevotions = onSnapshot(
      devotionsRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
        setDevotions(list);
      },
      (err) => console.error('devotions snapshot error:', err)
    );

    const unsubMeditations = onSnapshot(
      meditationsRef,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          .sort((a, b) => (a.date < b.date ? 1 : -1));
        setMeditations(list);
      },
      (err) => console.error('meditations snapshot error:', err)
    );

    const unsubVisits = onSnapshot(
      visitsRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
        setVisits(list);
      },
      (err) => console.error('visits snapshot error:', err)
    );

    const unsubNotices = onSnapshot(
      noticesRef,
      (snap) => {
        const dbMap = new Map();
        snap.docs.forEach((d) => {
          dbMap.set(d.id, { ...d.data(), id: d.id });
        });
        const mergedDefaults = DEFAULT_NOTICES.map((def) =>
          dbMap.has(def.id) ? dbMap.get(def.id) : def
        ).filter((n) => !n.deleted);
        const defaultIds = new Set(DEFAULT_NOTICES.map((def) => def.id));
        const customNotices = Array.from(dbMap.values()).filter(
          (n) => !defaultIds.has(n.id) && !n.deleted
        );
        const mergedList = [...customNotices, ...mergedDefaults].sort((a, b) =>
          (a.createdAt || 0) < (b.createdAt || 0) ? 1 : -1
        );
        setNotices(mergedList);
      },
      (err) => console.error('notices snapshot error:', err)
    );

    return () => {
      unsubMembers();
      unsubAdmins();
      unsubDevotions();
      unsubMeditations();
      unsubVisits();
      unsubNotices();
    };
  }, [firebaseUser]);

  // 로그인한 성도의 오늘 방문 기록을 하루 1회 자동 저장
  useEffect(() => {
    if (!firebaseUser || !db || !currentUser?.uid) return;
    const visitId = `${todayStr}_${currentUser.uid}`;
    const visitRef = doc(db, 'artifacts', appId, 'public', 'data', 'visits', visitId);
    setDoc(
      visitRef,
      {
        date: todayStr,
        userId: currentUser.uid,
        visitedAt: Date.now(),
      },
      { merge: true }
    ).catch((err) => console.error('visit record error:', err));
  }, [firebaseUser, currentUser?.uid, todayStr]);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('nadolmuk_current_user', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('nadolmuk_current_user');
      }
    } catch {
      // ignore storage errors
    }
  }, [currentUser]);

  // 현재 로그인한 회원 정보가 DB에서 변경되면 자동 반영, 삭제된 계정이면 즉시 로그아웃
  useEffect(() => {
    if (!currentUser || !membersLoaded) return;
    const latest = members.find((m) => m.uid === currentUser.uid);
    if (!latest) {
      setCurrentUser(null);
      try {
        localStorage.removeItem('nadolmuk_current_user');
      } catch {
        // ignore storage errors
      }
      showToast('삭제되었거나 존재하지 않는 계정입니다. 다시 로그인해 주세요.');
      return;
    }
    if (
      latest.name !== currentUser.name ||
      latest.email !== currentUser.email ||
      latest.cellGroup !== currentUser.cellGroup ||
      (latest.photoUrl || '') !== (currentUser.photoUrl || '')
    ) {
      setCurrentUser(latest);
    }
  }, [members, membersLoaded, currentUser]);

  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [memberSortMode, setMemberSortMode] = useState('name');
  const [newDevotion, setNewDevotion] = useState({
    date: todayStr,
    videoUrl: '',
  });
  const [isRegisteringVideo, setIsRegisteringVideo] = useState(false);

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const dateInputRef = useRef(null);
  const communityDateInputRef = useRef(null);
  const dailyDateInputRef = useRef(null);
  const monthlyMonthInputRef = useRef(null);
  const personalMonthInputRef = useRef(null);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(todayStr);
  const [meditationInput, setMeditationInput] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [cellFilter, setCellFilter] = useState('all');
  const [communityDate, setCommunityDate] = useState(todayStr);

  const [editingId, setEditingId] = useState(null);
  const [editingContent, setEditingContent] = useState('');
  const [editingPublic, setEditingPublic] = useState(true);

  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState(null);
  const [memberToEdit, setMemberToEdit] = useState(null);
  const [editMemberForm, setEditMemberForm] = useState({
    name: '',
    email: '',
    cellGroup: 'cell-1',
    photoUrl: '',
  });
  const [meditationToDelete, setMeditationToDelete] = useState(null);
  const [noticeToDelete, setNoticeToDelete] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileVerified, setProfileVerified] = useState(false);
  const [profilePasswordCheck, setProfilePasswordCheck] = useState('');
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    cellGroup: 'cell-1',
    photoUrl: '',
    newPassword: '',
    newPasswordConfirm: '',
  });
  const [toast, setToast] = useState('');
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  const isDevotionOpened = (dateStr) => {
    const openTime = new Date(`${dateStr}T06:00:00`).getTime();
    return currentTime >= openTime;
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  // 프로필 사진 파일 선택 및 자동 압축 핸들러 (320x320 JPEG 75%)
  const handleSelectPhoto = async (e, targetFormSetter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingPhoto(true);
    try {
      const compressedDataUrl = await compressImageToSquareJpeg(file, 320, 0.75);
      targetFormSetter((prev) => ({ ...prev, photoUrl: compressedDataUrl }));
      showToast('프로필 사진이 320×320으로 압축되어 첨부되었습니다.');
    } catch (err) {
      console.error(err);
      showToast(err?.message || '사진 처리 중 오류가 발생했습니다.');
    } finally {
      setIsCompressingPhoto(false);
      e.target.value = '';
    }
  };

  // 공지사항 이미지 선택 및 자동 압축 핸들러 (최대 너비 960px, JPEG 75%)
  const handleSelectNoticeImage = async (e, targetFormSetter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingNoticeImage(true);
    try {
      const compressedDataUrl = await compressNoticeImage(file, 960, 0.75);
      targetFormSetter((prev) => ({ ...prev, imageUrl: compressedDataUrl }));
      showToast('공지 이미지가 자동 압축되어 첨부되었습니다.');
    } catch (err) {
      console.error(err);
      showToast(err?.message || '이미지 처리 중 오류가 발생했습니다.');
    } finally {
      setIsCompressingNoticeImage(false);
      e.target.value = '';
    }
  };

  const handleShareApp = async () => {
    const shareUrl = window.location.href || 'https://hsm-qt.vercel.app/';
    const shareData = {
      title: '한소망교회 나를 돌아보는 묵상(나돌묵)',
      text: '말씀으로 성찰하는 삶, 함께 나누는 은혜. 매일의 묵상을 함께 나눠요!',
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('앱 주소가 복사되었습니다! 원하는 곳에 붙여넣어 공유해 주세요.');
    } catch {
      const tempInput = document.createElement('input');
      tempInput.value = shareUrl;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
      showToast('앱 주소가 복사되었습니다! 원하는 곳에 붙여넣어 공유해 주세요.');
    }
  };

  const getCellGroupName = (id) =>
    CELL_GROUPS.find((c) => c.id === id)?.name || id;

  const normalizeEmail = (email) => (email || '').trim().toLowerCase();
  const normalizeId = (id) => (id || '').trim().toLowerCase();

  const nameHasInvalidChar =
    authMode === 'signup' &&
    authForm.name.length > 0 &&
    /[^가-힣ㄱ-ㅎㅏ-ㅣ\s]/.test(authForm.name);
  const birthHasInvalidChar =
    authMode === 'signup' &&
    authForm.birthDate.length > 0 &&
    /[^0-9]/.test(authForm.birthDate);
  const birthWrongLength =
    authMode === 'signup' &&
    authForm.birthDate.length > 0 &&
    !birthHasInvalidChar &&
    authForm.birthDate.length !== 6;
  const userIdHasInvalidChar =
    authMode === 'signup' &&
    authForm.userIdInput.length > 0 &&
    /[^a-zA-Z0-9]/.test(authForm.userIdInput);
  const userIdTooShort =
    authMode === 'signup' &&
    authForm.userIdInput.length > 0 &&
    !userIdHasInvalidChar &&
    authForm.userIdInput.length < 4;

  const isSuperAdminAccount = (account) => {
    if (!account) return false;
    const idVal = normalizeId(account.loginId || account.userIdInput || '');
    const emailVal = normalizeEmail(account.email || '');
    return idVal === normalizeId(SUPER_ADMIN_ID) || emailVal === normalizeId(SUPER_ADMIN_ID);
  };

  const isAdmin =
    currentUser &&
    (isSuperAdminAccount(currentUser) ||
      adminEmails.some((e) => {
        const key = normalizeId(e);
        return (
          key === normalizeId(currentUser.loginId || '') ||
          key === normalizeEmail(currentUser.email || '')
        );
      }));

  const handleCheckDuplicateId = () => {
    const raw = authForm.userIdInput.trim();
    if (!raw) {
      setIdCheckStatus('invalid');
      showToast('아이디를 입력해 주세요.');
      return;
    }
    if (/[^a-zA-Z0-9]/.test(raw) || raw.length < 4) {
      setIdCheckStatus('invalid');
      showToast('아이디는 4글자 이상 영문 또는 숫자로 입력해 주세요.');
      return;
    }
    const target = normalizeId(raw);
    const exists = members.some(
      (m) =>
        normalizeId(m.loginId || '') === target ||
        normalizeEmail(m.email || '') === target
    );
    if (exists) {
      setIdCheckStatus('duplicate');
    } else {
      setIdCheckStatus('available');
    }
  };

  const isTodayOrFuture = selectedDate >= todayStr;

  const isSundaySelected = useMemo(() => {
    return new Date(`${selectedDate}T00:00:00`).getDay() === 0;
  }, [selectedDate]);

  const shiftSelectedDate = (days) => {
    const base = new Date(`${selectedDate}T00:00:00`);
    base.setDate(base.getDate() + days);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    const d = String(base.getDate()).padStart(2, '0');
    const nextDate = `${y}-${m}-${d}`;
    if (nextDate > todayStr) {
      showToast('오늘 이후의 날짜는 이동할 수 없습니다.');
      return;
    }
    setSelectedDate(nextDate);
  };

  const shiftCommunityDate = (days) => {
    const base = new Date(`${communityDate}T00:00:00`);
    base.setDate(base.getDate() + days);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    const d = String(base.getDate()).padStart(2, '0');
    const nextDate = `${y}-${m}-${d}`;
    if (nextDate > todayStr) {
      showToast('오늘 이후의 날짜는 이동할 수 없습니다.');
      return;
    }
    setCommunityDate(nextDate);
  };

  const shiftStatsDate = (days) => {
    const base = new Date(`${statsDate}T00:00:00`);
    base.setDate(base.getDate() + days);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    const d = String(base.getDate()).padStart(2, '0');
    const nextDate = `${y}-${m}-${d}`;
    if (nextDate > todayStr) {
      showToast('오늘 이후의 날짜는 이동할 수 없습니다.');
      return;
    }
    setStatsDate(nextDate);
    setSelectedStatsCell(null);
  };

  const currentMonthStr = todayStr.slice(0, 7);
  const shiftStatsMonth = (monthsOffset) => {
    const [yStr, mStr] = statsMonth.split('-');
    const base = new Date(Number(yStr), Number(mStr) - 1 + monthsOffset, 1);
    const nextMonth = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}`;
    if (nextMonth > currentMonthStr) {
      showToast('당월 이후의 월은 이동할 수 없습니다.');
      return;
    }
    setStatsMonth(nextMonth);
    setSelectedStatsCell(null);
  };

  const formatKoreanMonth = (monthStr) => {
    const [y, m] = (monthStr || currentMonthStr).split('-');
    return `${y}년 ${Number(m)}월`;
  };

  const handleOpenMonthPicker = (inputRef) => {
    const el = inputRef?.current;
    if (!el) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
        return;
      } catch {
        // ignore
      }
    }
    el.focus();
    el.click();
  };

  const todayDevotion = useMemo(() => {
    const exactMatch = devotions.find((d) => d.date === selectedDate);
    if (exactMatch && isDevotionOpened(exactMatch.date)) {
      return exactMatch;
    }
    if (devotions.length === 0) return null;
    const openedSorted = devotions
      .filter((d) => isDevotionOpened(d.date))
      .slice()
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    return (
      openedSorted.find((d) => d.date <= selectedDate) ||
      openedSorted[0] ||
      null
    );
  }, [devotions, selectedDate, currentTime]);

  const todayVideoId = useMemo(
    () => extractYoutubeId(todayDevotion?.videoUrl),
    [todayDevotion]
  );

  useEffect(() => {
    if (!todayDevotion?.id || !todayDevotion?.videoUrl || todayDevotion.title) {
      return;
    }
    let cancelled = false;
    fetchYoutubeTitle(todayDevotion.videoUrl).then((fetchedTitle) => {
      if (!cancelled && fetchedTitle) {
        setDevotions((prev) =>
          prev.map((d) =>
            d.id === todayDevotion.id ? { ...d, title: fetchedTitle } : d
          )
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [todayDevotion?.id, todayDevotion?.videoUrl, todayDevotion?.title]);

  const myMeditations = useMemo(() => {
    if (!currentUser) return [];
    return meditations
      .filter((m) => m.userId === currentUser.uid)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [meditations, currentUser]);

  const displayedMyMeditations = useMemo(() => {
    if (showCalendar && selectedCalendarDate) {
      return myMeditations.filter((m) => m.date === selectedCalendarDate);
    }
    return myMeditations;
  }, [myMeditations, showCalendar, selectedCalendarDate]);

  const todayMyMeditation = useMemo(() => {
    if (!currentUser) return null;
    return meditations.find(
      (m) => m.userId === currentUser.uid && m.date === selectedDate
    );
  }, [meditations, currentUser, selectedDate]);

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
      const dt = new Date(`${dateStr}T00:00:00`);
      return {
        date: dateStr,
        dayNum: dt.getDate(),
        label: dateStr === todayStr ? '오늘' : `${dt.getDate()}일`,
        completed: completedDateSet.has(dateStr),
        isToday: dateStr === todayStr,
      };
    });
  }, [completedDateSet, todayStr]);

  const streakCount = useMemo(() => {
    const currentMonthPrefix = todayStr.slice(0, 7);
    let count = 0;
    completedDateSet.forEach((d) => {
      if (d.startsWith(currentMonthPrefix)) {
        count += 1;
      }
    });
    return count;
  }, [completedDateSet, todayStr]);

  const currentMonthCount = useMemo(() => {
    const prefix = `${calendarMonth.getFullYear()}-${String(
      calendarMonth.getMonth() + 1
    ).padStart(2, '0')}`;
    let count = 0;
    completedDateSet.forEach((d) => {
      if (d.startsWith(prefix)) count += 1;
    });
    return count;
  }, [calendarMonth, completedDateSet]);

  const publicMeditations = useMemo(() => {
    return meditations.filter((m) => {
      if (!m.isPublic) return false;
      if (communityDate && m.date !== communityDate) return false;
      if (cellFilter !== 'all' && m.cellGroup !== cellFilter) return false;
      return true;
    });
  }, [meditations, communityDate, cellFilter]);

  const memberPhotoMap = useMemo(() => {
    const map = new Map();
    members.forEach((m) => {
      if (m.photoUrl) map.set(m.uid, m.photoUrl);
    });
    return map;
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    const list = !q
      ? members
      : members.filter(
          (m) =>
            (m.name || '').toLowerCase().includes(q) ||
            (m.loginId || '').toLowerCase().includes(q) ||
            (m.email || '').toLowerCase().includes(q) ||
            (m.birthDate || '').toLowerCase().includes(q) ||
            getCellGroupName(m.cellGroup).toLowerCase().includes(q)
        );
    return list
      .slice()
      .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ko'));
  }, [members, memberSearch]);

  const groupedMembersByCell = useMemo(() => {
    const groups = [];
    const cellOrder = new Map(CELL_GROUPS.map((c, idx) => [c.id, idx]));
    const bucket = new Map();

    filteredMembers.forEach((m) => {
      const key = m.cellGroup || 'visitor';
      if (!bucket.has(key)) bucket.set(key, []);
      bucket.get(key).push(m);
    });

    const sortedKeys = Array.from(bucket.keys()).sort((a, b) => {
      const ia = cellOrder.has(a) ? cellOrder.get(a) : 999;
      const ib = cellOrder.has(b) ? cellOrder.get(b) : 999;
      if (ia !== ib) return ia - ib;
      return getCellGroupName(a).localeCompare(getCellGroupName(b), 'ko');
    });

    sortedKeys.forEach((key) => {
      groups.push({
        id: key,
        name: getCellGroupName(key),
        members: bucket.get(key),
      });
    });

    return groups;
  }, [filteredMembers]);

  const adminList = useMemo(() => {
    const list = adminEmails.slice();
    if (!list.some((e) => normalizeId(e) === normalizeId(SUPER_ADMIN_ID))) {
      list.unshift(SUPER_ADMIN_ID);
    }
    return Array.from(new Set(list))
      .map((identifier) => {
        const key = normalizeId(identifier);
        const matched = members.find(
          (m) =>
            normalizeId(m.loginId || '') === key ||
            normalizeEmail(m.email || '') === key
        );
        return {
          email: identifier,
          name: matched?.name || (key === normalizeId(SUPER_ADMIN_ID) ? '최고 관리자' : '미등록 회원'),
          cellGroup: matched?.cellGroup || '-',
          isSuper: key === normalizeId(SUPER_ADMIN_ID),
        };
      })
      .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ko'));
  }, [adminEmails, members]);

  const dailyStats = useMemo(() => {
    const list = meditations.filter((m) => m.date === statsDate);
    const visitCount = visits.filter((v) => v.date === statsDate).length;
    const byCell = {};
    CELL_GROUPS.forEach((c) => {
      byCell[c.id] = { id: c.id, name: c.name, count: 0, writers: [] };
    });
    list.forEach((m) => {
      const key = m.cellGroup || 'visitor';
      if (!byCell[key]) {
        byCell[key] = {
          id: key,
          name: getCellGroupName(key),
          count: 0,
          writers: [],
        };
      }
      byCell[key].count += 1;
      byCell[key].writers.push({
        id: m.id,
        name: m.authorName,
        date: m.date,
        isPublic: m.isPublic,
      });
    });
    return {
      total: list.length,
      visits: visitCount,
      cellList: Object.values(byCell),
    };
  }, [meditations, visits, statsDate]);

  const dailyTrendChart = useMemo(() => {
    const monthPrefix = statsDate.slice(0, 7);
    const [yStr, mStr] = monthPrefix.split('-');
    const year = Number(yStr);
    const month = Number(mStr);
    const lastDay = new Date(year, month, 0).getDate();
    const days = Array.from({ length: lastDay }, (_, idx) => idx + 1);

    const palette = [
      '#C49A45', '#059669', '#3B82F6', '#E11D48', '#7C3AED',
      '#D97706', '#0D9488', '#2563EB', '#DB2777', '#4F46E5',
      '#65A30D', '#0891B2', '#EA580C', '#9333EA', '#DC2626',
      '#64748B', '#1F2937',
    ];

    const seriesMap = {};
    CELL_GROUPS.forEach((c, idx) => {
      seriesMap[c.id] = {
        id: c.id,
        name: c.name,
        color: palette[idx % palette.length],
        counts: new Array(lastDay).fill(0),
        total: 0,
      };
    });

    meditations.forEach((m) => {
      if (!m.date || !m.date.startsWith(monthPrefix)) return;
      const dayNum = Number(m.date.slice(8, 10));
      if (dayNum < 1 || dayNum > lastDay) return;
      const key = m.cellGroup || 'visitor';
      if (!seriesMap[key]) return;
      seriesMap[key].counts[dayNum - 1] += 1;
      seriesMap[key].total += 1;
    });

    const series = Object.values(seriesMap);
    const totalCounts = days.map((_, dayIdx) =>
      series.reduce((sum, s) => sum + s.counts[dayIdx], 0)
    );
    const grandTotal = totalCounts.reduce((sum, v) => sum + v, 0);
    const maxCount = Math.max(
      ...totalCounts,
      ...series.flatMap((s) => s.counts),
      1
    );

    return {
      monthLabel: `${year}년 ${month}월`,
      days,
      lastDay,
      series,
      totalCounts,
      grandTotal,
      maxCount,
    };
  }, [meditations, statsDate]);

  const monthlyStats = useMemo(() => {
    const list = meditations.filter(
      (m) => m.date && m.date.startsWith(statsMonth)
    );
    const monthVisitCount = visits.filter(
      (v) => v.date && v.date.startsWith(statsMonth)
    ).length;
    const uniqueUsers = new Set(list.map((m) => m.userId));
    const byCell = {};
    const byDate = {};

    CELL_GROUPS.forEach((c) => {
      byCell[c.id] = {
        id: c.id,
        name: c.name,
        count: 0,
        writersMap: {},
      };
    });

    list.forEach((m) => {
      const key = m.cellGroup || 'visitor';
      if (!byCell[key]) {
        byCell[key] = {
          id: key,
          name: getCellGroupName(key),
          count: 0,
          writersMap: {},
        };
      }
      byCell[key].count += 1;
      const wKey = m.userId || m.authorName;
      if (!byCell[key].writersMap[wKey]) {
        byCell[key].writersMap[wKey] = {
          id: wKey,
          name: m.authorName,
          count: 0,
        };
      }
      byCell[key].writersMap[wKey].count += 1;

      byDate[m.date] = (byDate[m.date] || 0) + 1;
    });

    const cellList = Object.values(byCell).map((c) => ({
      id: c.id,
      name: c.name,
      count: c.count,
      writers: Object.values(c.writersMap).sort((a, b) => b.count - a.count),
    }));

    const dateList = Object.entries(byDate)
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .map(([date, count]) => ({ date, count }));

    return {
      total: list.length,
      participants: uniqueUsers.size,
      visits: monthVisitCount,
      cellList,
      dateList,
    };
  }, [meditations, visits, statsMonth]);

  const personalMonthlyStats = useMemo(() => {
    const monthMeds = meditations.filter(
      (m) => m.date && m.date.startsWith(statsMonth)
    );
    const medsByUser = new Map();
    monthMeds.forEach((m) => {
      if (!medsByUser.has(m.userId)) medsByUser.set(m.userId, []);
      medsByUser.get(m.userId).push(m);
    });

    const q = personalSearch.trim().toLowerCase();
    return members
      .filter((m) => {
        if (!q) return true;
        return (
          (m.name || '').toLowerCase().includes(q) ||
          getCellGroupName(m.cellGroup).toLowerCase().includes(q)
        );
      })
      .map((m) => {
        const list = (medsByUser.get(m.uid) || [])
          .slice()
          .sort((a, b) => (a.date < b.date ? 1 : -1));
        return {
          uid: m.uid,
          name: m.name,
          cellGroup: m.cellGroup,
          count: list.length,
          dates: list,
        };
      })
      .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ko'));
  }, [members, meditations, statsMonth, personalSearch]);

  const groupedPersonalStatsByCell = useMemo(() => {
    const groups = [];
    const cellOrder = new Map(CELL_GROUPS.map((c, idx) => [c.id, idx]));
    const bucket = new Map();

    personalMonthlyStats.forEach((p) => {
      const key = p.cellGroup || 'visitor';
      if (!bucket.has(key)) bucket.set(key, []);
      bucket.get(key).push(p);
    });

    const sortedKeys = Array.from(bucket.keys()).sort((a, b) => {
      const ia = cellOrder.has(a) ? cellOrder.get(a) : 999;
      const ib = cellOrder.has(b) ? cellOrder.get(b) : 999;
      if (ia !== ib) return ia - ib;
      return getCellGroupName(a).localeCompare(getCellGroupName(b), 'ko');
    });

    sortedKeys.forEach((key) => {
      groups.push({
        id: key,
        name: getCellGroupName(key),
        members: bucket.get(key),
      });
    });

    return groups;
  }, [personalMonthlyStats]);

  const handleSelectAllExportDates = () => {
    if (meditations.length === 0) {
      showToast('등록된 묵상이 없습니다.');
      return;
    }
    const dates = meditations
      .map((m) => m.date)
      .filter(Boolean)
      .sort();
    setExportStartDate(dates[0]);
    setExportEndDate(dates[dates.length - 1]);
  };

  const handleDownloadCSV = () => {
    if (!exportStartDate || !exportEndDate) {
      showToast('시작일과 종료일을 모두 선택해 주세요.');
      return;
    }
    if (exportStartDate > exportEndDate) {
      showToast('시작일이 종료일보다 늦을 수 없습니다.');
      return;
    }

    const targets = meditations
      .filter(
        (m) =>
          m.isPublic &&
          m.date &&
          m.date >= exportStartDate &&
          m.date <= exportEndDate
      )
      .slice()
      .sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? -1 : 1;
        return (a.authorName || '').localeCompare(b.authorName || '', 'ko');
      });

    if (targets.length === 0) {
      showToast('선택한 기간에 공개된 묵상이 없습니다.');
      return;
    }

    const escapeCsv = (val) => {
      const str = String(val ?? '');
      if (str.includes('"') || str.includes(',') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headers = [
      '날짜',
      '이름',
      '속교회',
      '공개여부',
      '묵상내용',
      '아멘',
      '은혜',
      '감사',
      '찬양',
    ];

    const rows = targets.map((m) => {
      const r = m.reactions || {};
      return [
        escapeCsv(m.date),
        escapeCsv(m.authorName),
        escapeCsv(getCellGroupName(m.cellGroup)),
        escapeCsv(m.isPublic ? '공개' : '비공개'),
        escapeCsv(m.content),
        escapeCsv(r.amen || 0),
        escapeCsv(r.grace || 0),
        escapeCsv(r.thanks || 0),
        escapeCsv(r.praise || 0),
      ].join(',');
    });

    const csvContent = `\uFEFF${headers.join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `한소망교회_묵상기록_${exportStartDate}_${exportEndDate}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(`${targets.length}건의 묵상 기록이 다운로드되었습니다.`);
  };

  const downloadCsvFile = (filename, lines) => {
    const csvContent = `\uFEFF${lines.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const escapeCsvValue = (val) => {
    const str = String(val ?? '');
    if (str.includes('"') || str.includes(',') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const handleDownloadDailyStatsCSV = () => {
    const lines = [
      ['날짜', '총 묵상 수', '방문자 수'].map(escapeCsvValue).join(','),
      [statsDate, dailyStats.total, dailyStats.visits].map(escapeCsvValue).join(','),
      '',
      ['속교회', '묵상 건수', '작성자 명단'].map(escapeCsvValue).join(','),
      ...dailyStats.cellList.map((cell) => {
        const names = cell.writers
          .map((w) => `${w.name}${!w.isPublic ? '(비공개)' : ''}`)
          .join(', ');
        return [cell.name, cell.count, names].map(escapeCsvValue).join(',');
      }),
    ];
    downloadCsvFile(`한소망교회_일별묵상현황_${statsDate}.csv`, lines);
    showToast(`${statsDate} 일별 묵상 현황이 다운로드되었습니다.`);
  };

  const handleDownloadMonthlyStatsCSV = () => {
    const lines = [
      ['대상 월', '총 묵상 수', '참여 인원', '월별 방문자 수'].map(escapeCsvValue).join(','),
      [statsMonth, monthlyStats.total, monthlyStats.participants, monthlyStats.visits]
        .map(escapeCsvValue)
        .join(','),
      '',
      ['[속교회별 월간 누적]'],
      ['속교회', '묵상 건수', '참여자 명단(횟수)'].map(escapeCsvValue).join(','),
      ...monthlyStats.cellList.map((cell) => {
        const writers = cell.writers
          .map((w) => `${w.name}(${w.count}회)`)
          .join(', ');
        return [cell.name, cell.count, writers].map(escapeCsvValue).join(',');
      }),
      '',
      ['[일자별 묵상 현황]'],
      ['날짜', '묵상 건수'].map(escapeCsvValue).join(','),
      ...monthlyStats.dateList.map((d) =>
        [d.date, d.count].map(escapeCsvValue).join(',')
      ),
    ];
    downloadCsvFile(`한소망교회_월별묵상보고_${statsMonth}.csv`, lines);
    showToast(`${formatKoreanMonth(statsMonth)} 월별 묵상 보고가 다운로드되었습니다.`);
  };

  const handleDownloadPersonalStatsCSV = () => {
    if (personalMonthlyStats.length === 0) {
      showToast('다운로드할 성도 데이터가 없습니다.');
      return;
    }
    const orderedList =
      personalSortMode === 'name'
        ? personalMonthlyStats
        : groupedPersonalStatsByCell.flatMap((g) => g.members);

    const lines = [
      ['대상 월', '이름', '속교회', '묵상 횟수', '묵상 날짜 목록']
        .map(escapeCsvValue)
        .join(','),
      ...orderedList.map((person) => {
        const dates = person.dates
          .map((m) => `${m.date}${!m.isPublic ? '(비공개)' : ''}`)
          .join(', ');
        return [
          statsMonth,
          person.name,
          getCellGroupName(person.cellGroup),
          person.count,
          dates,
        ]
          .map(escapeCsvValue)
          .join(',');
      }),
    ];
    downloadCsvFile(`한소망교회_개인묵상현황_${statsMonth}.csv`, lines);
    showToast(`${formatKoreanMonth(statsMonth)} 개인 묵상 현황이 다운로드되었습니다.`);
  };

  const handlePostMeditation = async (e) => {
    e.preventDefault();
    if (!meditationInput.trim() || !currentUser || !firebaseUser) return;

    if (todayMyMeditation) {
      showToast('하루에 하나의 묵상만 작성할 수 있습니다.');
      return;
    }

    const newId = `med-${Date.now()}`;
    const newItem = {
      id: newId,
      userId: currentUser.uid,
      authorName: currentUser.name,
      authorPhoto: currentUser.photoUrl || '',
      cellGroup: currentUser.cellGroup,
      date: selectedDate,
      content: meditationInput.trim(),
      isPublic,
      reactions: { amen: 0, grace: 0, thanks: 0, praise: 0 },
      reactedBy: { amen: [], grace: [], thanks: [], praise: [] },
    };

    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'meditations', newId),
        newItem
      );
      setMeditationInput('');
      showToast(`${selectedDate} 묵상이 저장되었습니다.`);
    } catch (err) {
      console.error(err);
      showToast('묵상 저장 중 오류가 발생했습니다.');
    }
  };

  const startEditMeditation = (item) => {
    setEditingId(item.id);
    setEditingContent(item.content);
    setEditingPublic(item.isPublic);
  };

  const cancelEditMeditation = () => {
    setEditingId(null);
    setEditingContent('');
  };

  const saveEditMeditation = async (id) => {
    if (!editingContent.trim()) {
      showToast('묵상 내용을 입력해 주세요.');
      return;
    }
    if (!firebaseUser) return;
    try {
      await updateDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'meditations', id),
        {
          content: editingContent.trim(),
          isPublic: editingPublic,
        }
      );
      setEditingId(null);
      setEditingContent('');
      showToast('묵상이 수정되었습니다.');
    } catch (err) {
      console.error(err);
      showToast('수정 중 오류가 발생했습니다.');
    }
  };

  const handleConfirmDeleteMeditation = async () => {
    if (!meditationToDelete || !firebaseUser) return;
    try {
      await deleteDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'meditations',
          meditationToDelete.id
        )
      );
      setMeditationToDelete(null);
      showToast('묵상이 삭제되었습니다.');
    } catch (err) {
      console.error(err);
      showToast('삭제 중 오류가 발생했습니다.');
    }
  };

  const handleReaction = async (id, key) => {
    if (!currentUser || !firebaseUser) return;
    const uid = currentUser.uid;
    const target = meditations.find((m) => m.id === id);
    if (!target) return;

    const currentReactions = target.reactions || {
      amen: 0,
      grace: 0,
      thanks: 0,
      praise: 0,
    };
    const currentReactedBy = target.reactedBy || {
      amen: [],
      grace: [],
      thanks: [],
      praise: [],
    };
    const usersForKey = Array.isArray(currentReactedBy[key])
      ? currentReactedBy[key]
      : [];

    const hasReacted = usersForKey.includes(uid);
    const nextUsers = hasReacted
      ? usersForKey.filter((u) => u !== uid)
      : [...usersForKey, uid];
    const nextCount = hasReacted
      ? Math.max(0, (currentReactions[key] || 0) - 1)
      : (currentReactions[key] || 0) + 1;

    try {
      await updateDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'meditations', id),
        {
          reactions: {
            ...currentReactions,
            [key]: nextCount,
          },
          reactedBy: {
            ...currentReactedBy,
            [key]: nextUsers,
          },
        }
      );
    } catch (err) {
      console.error(err);
    }
  };

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= lastDate; d++) {
      const mStr = String(month + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      const dateStr = `${year}-${mStr}-${dStr}`;
      cells.push({
        day: d,
        dateStr,
        completed: completedDateSet.has(dateStr),
        isToday: dateStr === todayStr,
      });
    }
    return cells;
  }, [calendarMonth, completedDateSet, todayStr]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!firebaseUser) {
      showToast(
        authError
          ? `서버 연결 오류: ${authError}`
          : '서버에 연결 중입니다. 잠시 후 다시 시도해 주세요.'
      );
      return;
    }

    if (authMode === 'signup') {
      const nameTrimmed = authForm.name.trim();
      const birthTrimmed = authForm.birthDate.trim();
      const idTrimmed = authForm.userIdInput.trim();

      if (!nameTrimmed) {
        showToast('이름(실명)을 입력해 주세요.');
        return;
      }
      if (/[^가-힣\s]/.test(nameTrimmed)) {
        showToast('이름은 한글만 입력할 수 있습니다.');
        return;
      }
      if (!birthTrimmed || /[^0-9]/.test(birthTrimmed) || birthTrimmed.length !== 6) {
        showToast('생년월일은 숫자 6자리로 입력해 주세요. (예: 900101)');
        return;
      }
      if (!idTrimmed || /[^a-zA-Z0-9]/.test(idTrimmed) || idTrimmed.length < 4) {
        showToast('아이디는 4글자 이상 영문 또는 숫자로 입력해 주세요.');
        return;
      }
      const targetId = normalizeId(idTrimmed);
      const exists = members.find(
        (m) =>
          normalizeId(m.loginId || '') === targetId ||
          normalizeEmail(m.email || '') === targetId
      );
      if (exists) {
        setIdCheckStatus('duplicate');
        showToast('이미 가입된 아이디입니다. 다른 아이디를 입력해 주세요.');
        return;
      }
      if (idCheckStatus !== 'available') {
        showToast('아이디 중복확인을 먼저 눌러 주세요.');
        return;
      }
      if (!authForm.password) {
        showToast('비밀번호를 입력해 주세요.');
        return;
      }
      if (authForm.password.length < 4) {
        showToast('비밀번호는 4자리 이상 입력해 주세요.');
        return;
      }
      if (authForm.password !== authForm.passwordConfirm) {
        showToast('비밀번호가 일치하지 않습니다.');
        return;
      }
      const newUid = `user-${Date.now()}`;
      const newUser = {
        uid: newUid,
        name: nameTrimmed,
        birthDate: birthTrimmed,
        loginId: idTrimmed,
        email: idTrimmed,
        password: authForm.password,
        cellGroup: authForm.cellGroup,
        photoUrl: authForm.photoUrl || '',
      };
      try {
        await setDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'members', newUid),
          newUser
        );
        setCurrentUser(newUser);
        setIdCheckStatus(null);
        setActiveTab('today');
        showToast('회원가입이 완료되었습니다.');
      } catch (err) {
        console.error(err);
        showToast(`회원가입 오류: ${err?.code || err?.message || '알 수 없는 오류'}`);
      }
    } else {
      const loginKey = normalizeId(authForm.userIdInput || authForm.email);
      if (!loginKey) {
        showToast('아이디를 입력해 주세요.');
        return;
      }
      const found = members.find(
        (m) =>
          normalizeId(m.loginId || '') === loginKey ||
          normalizeEmail(m.email || '') === loginKey
      );
      if (!found) {
        showToast('등록되지 않은 아이디입니다. 회원가입을 진행해 주세요.');
        return;
      }
      if (found.password && authForm.password !== found.password) {
        showToast('비밀번호가 일치하지 않습니다.');
        return;
      }
      setCurrentUser(found);
      setActiveTab('today');
      showToast(`${found.name}님 환영합니다!`);
    }
  };

  const handleConfirmWithdraw = async () => {
    if (!currentUser || !firebaseUser) return;
    const uid = currentUser.uid;
    const email = currentUser.email;

    try {
      const myMeds = meditations.filter((m) => m.userId === uid);
      await Promise.all(
        myMeds.map((m) =>
          deleteDoc(
            doc(db, 'artifacts', appId, 'public', 'data', 'meditations', m.id)
          )
        )
      );
      await deleteDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'members', uid)
      );
      if (normalizeId(email) !== normalizeId(SUPER_ADMIN_ID) && adminEmails.includes(email)) {
        await deleteDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'admins',
            encodeURIComponent(email)
          )
        );
      }
      setCurrentUser(null);
      setShowWithdrawModal(false);
      showToast('회원 탈퇴와 기존 묵상 삭제가 완료되었습니다.');
    } catch (err) {
      console.error(err);
      showToast('탈퇴 처리 중 오류가 발생했습니다.');
    }
  };

  const handleConfirmDeleteMember = async () => {
    if (!memberToDelete || !firebaseUser) return;
    try {
      const userMeds = meditations.filter((m) => m.userId === memberToDelete.uid);
      await Promise.all(
        userMeds.map((m) =>
          deleteDoc(
            doc(db, 'artifacts', appId, 'public', 'data', 'meditations', m.id)
          )
        )
      );
      await deleteDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'members',
          memberToDelete.uid
        )
      );
      setMemberToDelete(null);
      showToast('성도 정보가 삭제되었습니다.');
    } catch (err) {
      console.error(err);
      showToast('삭제 중 오류가 발생했습니다.');
    }
  };

  const openEditMemberModal = (member) => {
    setMemberToEdit(member);
    setEditMemberForm({
      name: member.name || '',
      email: member.loginId || member.email || '',
      cellGroup: member.cellGroup || 'cell-1',
      photoUrl: member.photoUrl || '',
    });
  };

  const handleSaveMemberEdit = async (e) => {
    e.preventDefault();
    if (!memberToEdit || !firebaseUser) return;
    const trimmedName = editMemberForm.name.trim();
    const trimmedEmail = editMemberForm.email.trim();
    const nextCellGroup = editMemberForm.cellGroup;
    const nextPhotoUrl = editMemberForm.photoUrl || '';
    if (!trimmedName || !trimmedEmail) {
      showToast('이름과 아이디를 모두 입력해 주세요.');
      return;
    }

    const emailTaken = members.some(
      (m) =>
        m.uid !== memberToEdit.uid &&
        (normalizeId(m.loginId || '') === normalizeId(trimmedEmail) ||
          normalizeEmail(m.email || '') === normalizeEmail(trimmedEmail))
    );
    if (emailTaken) {
      showToast('이미 사용 중인 아이디입니다.');
      return;
    }

    const oldEmail = memberToEdit.email;

    try {
      await updateDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'members', memberToEdit.uid),
        {
          name: trimmedName,
          loginId: trimmedEmail,
          email: trimmedEmail,
          cellGroup: nextCellGroup,
          photoUrl: nextPhotoUrl,
        }
      );
      const userMeds = meditations.filter((m) => m.userId === memberToEdit.uid);
      await Promise.all(
        userMeds.map((m) =>
          updateDoc(
            doc(db, 'artifacts', appId, 'public', 'data', 'meditations', m.id),
            {
              authorName: trimmedName,
              cellGroup: nextCellGroup,
              authorPhoto: nextPhotoUrl,
            }
          )
        )
      );
      if (oldEmail && oldEmail !== trimmedEmail && adminEmails.includes(oldEmail)) {
        await deleteDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'admins',
            encodeURIComponent(oldEmail)
          )
        );
        await setDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'admins',
            encodeURIComponent(trimmedEmail)
          ),
          { email: trimmedEmail }
        );
      }
      setMemberToEdit(null);
      showToast('성도 정보가 수정되었습니다.');
    } catch (err) {
      console.error(err);
      showToast('성도 정보 수정 중 오류가 발생했습니다.');
    }
  };

  const openProfileModal = () => {
    if (!currentUser) return;
    setProfileForm({
      name: currentUser.name || '',
      email: currentUser.email || '',
      cellGroup: currentUser.cellGroup || 'cell-1',
      photoUrl: currentUser.photoUrl || '',
      newPassword: '',
      newPasswordConfirm: '',
    });
    setProfilePasswordCheck('');
    setProfileVerified(true);
    setShowProfileModal(true);
  };

  const handleVerifyProfilePassword = (e) => {
    e.preventDefault();
    if (!currentUser) return;
    if (profilePasswordCheck !== currentUser.password) {
      showToast('비밀번호가 일치하지 않습니다.');
      return;
    }
    setProfileVerified(true);
    setProfilePasswordCheck('');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!currentUser || !firebaseUser) return;

    const trimmedName = profileForm.name.trim();
    const trimmedEmail = profileForm.email.trim();
    const nextCellGroup = profileForm.cellGroup;
    const nextPhotoUrl = profileForm.photoUrl || '';
    const nextPassword = profileForm.newPassword;
    const nextPasswordConfirm = profileForm.newPasswordConfirm;

    if (!trimmedName || !trimmedEmail) {
      showToast('이름과 아이디를 모두 입력해 주세요.');
      return;
    }

    if (nextPassword || nextPasswordConfirm) {
      if (nextPassword.length < 4) {
        showToast('새 비밀번호는 4자리 이상 입력해 주세요.');
        return;
      }
      if (nextPassword !== nextPasswordConfirm) {
        showToast('새 비밀번호가 일치하지 않습니다.');
        return;
      }
    }

    const emailTaken = members.some(
      (m) => m.uid !== currentUser.uid && m.email === trimmedEmail
    );
    if (emailTaken) {
      showToast('이미 사용 중인 아이디입니다.');
      return;
    }

    const oldEmail = currentUser.email;
    const updatedUser = {
      ...currentUser,
      name: trimmedName,
      loginId: trimmedEmail,
      email: trimmedEmail,
      cellGroup: nextCellGroup,
      photoUrl: nextPhotoUrl,
      ...(nextPassword ? { password: nextPassword } : {}),
    };

    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'members', currentUser.uid),
        updatedUser
      );
      const myMeds = meditations.filter((m) => m.userId === currentUser.uid);
      await Promise.all(
        myMeds.map((m) =>
          updateDoc(
            doc(db, 'artifacts', appId, 'public', 'data', 'meditations', m.id),
            {
              authorName: trimmedName,
              cellGroup: nextCellGroup,
              authorPhoto: nextPhotoUrl,
            }
          )
        )
      );
      if (oldEmail !== trimmedEmail && adminEmails.includes(oldEmail)) {
        await deleteDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'admins',
            encodeURIComponent(oldEmail)
          )
        );
        await setDoc(
          doc(
            db,
            'artifacts',
            appId,
            'public',
            'data',
            'admins',
            encodeURIComponent(trimmedEmail)
          ),
          { email: trimmedEmail }
        );
      }
      setCurrentUser(updatedUser);
      setShowProfileModal(false);
      showToast('내 정보가 수정되었습니다.');
    } catch (err) {
      console.error(err);
      showToast('정보 수정 중 오류가 발생했습니다.');
    }
  };

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    if (!firebaseUser) return;
    const trimmed = newAdminEmail.trim();
    if (!trimmed) return;
    if (adminEmails.some((e) => normalizeId(e) === normalizeId(trimmed))) {
      showToast('이미 관리자로 등록된 아이디입니다.');
      return;
    }
    try {
      await setDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'admins',
          encodeURIComponent(trimmed)
        ),
        { email: trimmed }
      );
      setNewAdminEmail('');
      showToast('관리자 권한이 부여되었습니다.');
    } catch (err) {
      console.error(err);
      showToast('관리자 추가 중 오류가 발생했습니다.');
    }
  };

  const handleRemoveAdmin = async (email) => {
    if (!firebaseUser) return;
    if (normalizeId(email) === normalizeId(SUPER_ADMIN_ID)) {
      showToast('최고 관리자는 해제할 수 없습니다.');
      return;
    }
    try {
      await deleteDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'admins',
          encodeURIComponent(email)
        )
      );
      showToast('관리자 권한이 해제되었습니다.');
    } catch (err) {
      console.error(err);
      showToast('권한 해제 중 오류가 발생했습니다.');
    }
  };

  const handleAddDevotion = async (e) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (!newDevotion.date || !newDevotion.videoUrl.trim()) {
      showToast('공개 날짜와 유튜브 영상 주소를 입력해 주세요.');
      return;
    }
    const rawUrl = newDevotion.videoUrl.trim();
    if (!extractYoutubeId(rawUrl)) {
      showToast('올바른 유튜브 영상 주소를 입력해 주세요.');
      return;
    }

    setIsRegisteringVideo(true);
    const watchUrl = toYoutubeWatchUrl(rawUrl);
    const autoTitle = await fetchYoutubeTitle(watchUrl);
    setIsRegisteringVideo(false);

    try {
      await setDoc(
        doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'devotions',
          newDevotion.date
        ),
        {
          id: newDevotion.date,
          date: newDevotion.date,
          title: autoTitle || `${newDevotion.date} 묵상 말씀`,
          videoUrl: watchUrl,
        }
      );

      if (newDevotion.date <= todayStr && isDevotionOpened(newDevotion.date)) {
        setSelectedDate(newDevotion.date);
        showToast(`${newDevotion.date} 묵상 영상이 목록에 추가되었습니다.`);
      } else {
        showToast(
          `${newDevotion.date} 오전 6시에 공개되도록 목록에 추가되었습니다.`
        );
      }
      setNewDevotion({
        date: todayStr,
        videoUrl: '',
      });
    } catch (err) {
      console.error(err);
      showToast('영상 등록 중 오류가 발생했습니다.');
    }
  };

  const handleDeleteDevotion = async (id) => {
    if (!firebaseUser) return;
    try {
      await deleteDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'devotions', id)
      );
      showToast('묵상 영상이 삭제되었습니다.');
    } catch (err) {
      console.error(err);
      showToast('영상 삭제 중 오류가 발생했습니다.');
    }
  };

  const handleAddNotice = async (e) => {
    e.preventDefault();
    if (!firebaseUser || !currentUser) return;
    const titleTrimmed = newNotice.title.trim();
    const contentTrimmed = newNotice.content.trim();
    const imageUrl = newNotice.imageUrl || '';
    if (!titleTrimmed) {
      showToast('공지사항 제목을 입력해 주세요.');
      return;
    }
    if (!contentTrimmed && !imageUrl) {
      showToast('공지사항 내용 또는 이미지를 입력해 주세요.');
      return;
    }
    const id = `notice-${Date.now()}`;
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'notices', id),
        {
          id,
          title: titleTrimmed,
          content: contentTrimmed,
          imageUrl,
          date: todayStr,
          authorName: currentUser.name,
          createdAt: Date.now(),
        }
      );
      setNewNotice({ title: '', content: '', imageUrl: '' });
      setNoticePage(1);
      setAdminNoticePage(1);
      showToast('공지사항이 등록되었습니다.');
    } catch (err) {
      console.error(err);
      showToast('공지사항 등록 중 오류가 발생했습니다.');
    }
  };

  const handleDeleteNotice = async (id) => {
    if (!firebaseUser) return;
    if (String(id).startsWith('default-notice-')) {
      try {
        await setDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'notices', id),
          {
            id,
            deleted: true,
            updatedAt: Date.now(),
          }
        );
        setNotices((prev) => prev.filter((n) => n.id !== id));
        if (expandedNoticeId === id) setExpandedNoticeId(null);
        showToast('공지사항이 삭제되었습니다.');
      } catch (err) {
        console.error(err);
        showToast('공지사항 삭제 중 오류가 발생했습니다.');
      }
      return;
    }
    try {
      await deleteDoc(
        doc(db, 'artifacts', appId, 'public', 'data', 'notices', id)
      );
      if (expandedNoticeId === id) setExpandedNoticeId(null);
      showToast('공지사항이 삭제되었습니다.');
    } catch (err) {
      console.error(err);
      showToast('공지사항 삭제 중 오류가 발생했습니다.');
    }
  };

  const startEditNotice = (notice) => {
    setEditingNoticeId(notice.id);
    setEditingNoticeForm({
      title: notice.title || '',
      content: notice.content || '',
      imageUrl: notice.imageUrl || '',
    });
  };

  const cancelEditNotice = () => {
    setEditingNoticeId(null);
    setEditingNoticeForm({ title: '', content: '', imageUrl: '' });
  };

  const handleSaveEditNotice = async (notice) => {
    if (!firebaseUser) return;
    const titleTrimmed = editingNoticeForm.title.trim();
    const contentTrimmed = editingNoticeForm.content.trim();
    const imageUrl = editingNoticeForm.imageUrl || '';
    if (!titleTrimmed) {
      showToast('공지사항 제목을 입력해 주세요.');
      return;
    }
    if (!contentTrimmed && !imageUrl) {
      showToast('공지사항 내용 또는 이미지를 입력해 주세요.');
      return;
    }

    const updatedNotice = {
      ...notice,
      title: titleTrimmed,
      content: contentTrimmed,
      imageUrl,
      updatedAt: Date.now(),
    };

    try {
      if (String(notice.id).startsWith('default-notice-')) {
        await setDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'notices', notice.id),
          updatedNotice
        );
        setNotices((prev) =>
          prev.map((n) => (n.id === notice.id ? updatedNotice : n))
        );
      } else {
        await updateDoc(
          doc(db, 'artifacts', appId, 'public', 'data', 'notices', notice.id),
          {
            title: titleTrimmed,
            content: contentTrimmed,
            imageUrl: editingNoticeForm.imageUrl || '',
            updatedAt: Date.now(),
          }
        );
      }
      setEditingNoticeId(null);
      setEditingNoticeForm({ title: '', content: '', imageUrl: '' });
      showToast('공지사항이 수정되었습니다.');
    } catch (err) {
      console.error(err);
      showToast('공지사항 수정 중 오류가 발생했습니다.');
    }
  };

  const noticeTotalPages = Math.max(
    1,
    Math.ceil(notices.length / NOTICES_PER_PAGE)
  );
  const safeNoticePage = Math.min(noticePage, noticeTotalPages);
  const pagedNotices = notices.slice(
    (safeNoticePage - 1) * NOTICES_PER_PAGE,
    safeNoticePage * NOTICES_PER_PAGE
  );

  const adminNoticeTotalPages = Math.max(
    1,
    Math.ceil(notices.length / NOTICES_PER_PAGE)
  );
  const safeAdminNoticePage = Math.min(adminNoticePage, adminNoticeTotalPages);
  const pagedAdminNotices = notices.slice(
    (safeAdminNoticePage - 1) * NOTICES_PER_PAGE,
    safeAdminNoticePage * NOTICES_PER_PAGE
  );

  // 로그인 화면
  if (!currentUser) {
    return (
      <>
        {showSplash && <NadolmukSplash fading={splashFading} />}
        <div className="min-h-screen bg-[#F5F2EB] flex items-center justify-center p-4 text-[#262320]">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 border border-[#E7E1D6]">
            <div className="text-center mb-7">
              <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-[#FAF8F5] border border-[#E7E1D6] flex items-center justify-center">
                <ChurchLogo className="w-10 h-10" />
              </div>
              <p className="text-xs font-semibold tracking-[0.2em] text-[#C49A45] mb-1">
                한소망교회
              </p>
              <h1 className="text-2xl font-bold text-[#262320] tracking-tight">
                나를 돌아보는 묵상
              </h1>
              <p className="text-sm text-[#8C7A6B] mt-1.5">
                말씀으로 성찰하는 삶, 함께 나누는 은혜
              </p>
            </div>

            <div className="flex gap-2 mb-5 bg-[#F4F1EA] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                  authMode === 'login'
                    ? 'bg-white shadow text-[#262320]'
                    : 'text-[#8C7A6B]'
                }`}
              >
                로그인
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('signup')}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                  authMode === 'signup'
                    ? 'bg-white shadow text-[#262320]'
                    : 'text-[#8C7A6B]'
                }`}
              >
                회원가입
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'signup' && (
                <>
                  {/* 프로필 사진 첨부 (선택) */}
                  <div className="flex flex-col items-center gap-2 pb-1">
                    <div className="relative">
                      <label className="w-20 h-20 rounded-full bg-[#F4F1EA] border-2 border-dashed border-[#D6CEBF] flex items-center justify-center overflow-hidden cursor-pointer hover:border-[#C49A45] transition">
                        {authForm.photoUrl ? (
                          <img
                            src={authForm.photoUrl}
                            alt="프로필 미리보기"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex flex-col items-center text-[#8C7A6B]">
                            <Camera className="w-6 h-6" />
                            <span className="text-[10px] mt-0.5 font-medium">
                              사진 첨부
                            </span>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleSelectPhoto(e, setAuthForm)}
                          className="hidden"
                        />
                      </label>
                      {authForm.photoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setAuthForm((prev) => ({ ...prev, photoUrl: '' }))
                          }
                          className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#262320] text-white flex items-center justify-center shadow"
                          title="사진 삭제"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-[#8C7A6B]">
                      {isCompressingPhoto
                        ? '사진 압축 중...'
                        : '프로필 사진 (선택 · 320×320 자동 압축)'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      이름(실명)
                    </label>
                    <input
                      type="text"
                      value={authForm.name}
                      onChange={(e) =>
                        setAuthForm({ ...authForm, name: e.target.value })
                      }
                      placeholder="한글 이름을 입력해 주세요"
                      className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-none focus:ring-2 ${
                        nameHasInvalidChar
                          ? 'border-red-400 focus:ring-red-400'
                          : 'border-[#DED8CE] focus:ring-[#C49A45]'
                      }`}
                    />
                    {nameHasInvalidChar && (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        이름은 한글만 입력할 수 있습니다. (영문·숫자·기호 사용 불가)
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">
                      생년월일(6자리)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      value={authForm.birthDate}
                      onChange={(e) =>
                        setAuthForm({ ...authForm, birthDate: e.target.value })
                      }
                      placeholder="예: 900101 (숫자 6자리만 입력)"
                      className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-none focus:ring-2 ${
                        birthHasInvalidChar || birthWrongLength
                          ? 'border-red-400 focus:ring-red-400'
                          : 'border-[#DED8CE] focus:ring-[#C49A45]'
                      }`}
                    />
                    {birthHasInvalidChar && (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        점(.), 언더바(_) 등 기호 없이 숫자만 입력해 주세요.
                      </p>
                    )}
                    {!birthHasInvalidChar && birthWrongLength && (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        생년월일은 숫자 6자리로 입력해 주세요. (예: 900101)
                      </p>
                    )}
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium mb-1">아이디</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={authForm.userIdInput}
                    onChange={(e) => {
                      setAuthForm({ ...authForm, userIdInput: e.target.value });
                      if (authMode === 'signup') setIdCheckStatus(null);
                    }}
                    placeholder={
                      authMode === 'signup'
                        ? '4자 이상 영문/숫자 아이디'
                        : '아이디를 입력해 주세요'
                    }
                    className={`flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border focus:outline-none focus:ring-2 ${
                      authMode === 'signup' &&
                      (userIdHasInvalidChar ||
                        userIdTooShort ||
                        idCheckStatus === 'duplicate')
                        ? 'border-red-400 focus:ring-red-400'
                        : 'border-[#DED8CE] focus:ring-[#C49A45]'
                    }`}
                  />
                  {authMode === 'signup' && (
                    <button
                      type="button"
                      onClick={handleCheckDuplicateId}
                      className="px-3.5 py-2.5 rounded-xl bg-[#F4F1EA] hover:bg-[#EAE4D8] border border-[#DED8CE] text-xs font-bold text-[#262320] whitespace-nowrap shrink-0 transition"
                    >
                      중복확인
                    </button>
                  )}
                </div>
                {authMode === 'signup' && userIdHasInvalidChar && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    아이디는 영어 또는 숫자만 사용할 수 있습니다.
                  </p>
                )}
                {authMode === 'signup' && !userIdHasInvalidChar && userIdTooShort && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    아이디는 4글자 이상 입력해 주세요.
                  </p>
                )}
                {authMode === 'signup' && idCheckStatus === 'duplicate' && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">
                    이미 사용 중인 아이디입니다. 다른 아이디를 입력해 주세요.
                  </p>
                )}
                {authMode === 'signup' && idCheckStatus === 'available' && (
                  <p className="mt-1.5 text-xs font-medium text-[#059669]">
                    사용 가능한 아이디입니다.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">비밀번호</label>
                <input
                  type="password"
                  value={authForm.password}
                  onChange={(e) =>
                    setAuthForm({ ...authForm, password: e.target.value })
                  }
                  placeholder="비밀번호를 입력해 주세요 (4자리 이상)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED8CE] focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                />
                {authMode === 'signup' &&
                  authForm.password &&
                  authForm.password.length < 4 && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">
                      비밀번호는 4자리 이상 입력해 주세요.
                    </p>
                  )}
              </div>

              {authMode === 'signup' && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    비밀번호 확인
                  </label>
                  <input
                    type="password"
                    value={authForm.passwordConfirm}
                    onChange={(e) =>
                      setAuthForm({
                        ...authForm,
                        passwordConfirm: e.target.value,
                      })
                    }
                    placeholder="비밀번호를 한 번 더 입력해 주세요"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED8CE] focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                  />
                  {authForm.passwordConfirm &&
                    authForm.password !== authForm.passwordConfirm && (
                      <p className="mt-1.5 text-xs font-medium text-red-600">
                        비밀번호가 일치하지 않습니다. 다시 옳게 입력해 주세요.
                      </p>
                    )}
                </div>
              )}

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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DED8CE] bg-white focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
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
                disabled={isCompressingPhoto}
                className="w-full py-3 rounded-xl bg-[#262320] text-white font-semibold hover:bg-[#3A3531] disabled:opacity-60 transition"
              >
                {authMode === 'login' ? '로그인하기' : '가입하고 시작하기'}
              </button>
            </form>

            {toast && (
              <div className="mt-4 text-center text-sm text-[#5C4B3B] bg-[#F4F1EA] py-2 px-3 rounded-xl">
                {toast}
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {showSplash && <NadolmukSplash fading={splashFading} />}
      <div className="min-h-screen bg-[#F5F2EB] text-[#262320] pb-24">
        <header className="sticky top-0 z-20 bg-[#FCFBF8]/95 backdrop-blur border-b border-[#EAE5DC] px-4 py-3">
          <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white border border-[#EAE5DC] shadow-sm flex items-center justify-center shrink-0">
                <ChurchLogo className="w-7 h-7" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-[17px] font-bold tracking-tight text-[#262320] truncate">
                    나를 돌아보는 묵상
                  </h1>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#FBF2DC] text-[#C49A45] px-2 py-0.5 rounded-full shrink-0">
                    <Flame className="w-3 h-3 fill-[#C49A45]" />
                    {streakCount}일
                  </span>
                </div>
                <p className="text-[12px] text-[#8E8478] truncate">
                  한소망교회 · {getCellGroupName(currentUser.cellGroup)} ·{' '}
                  {currentUser.name}님
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleShareApp}
                className="text-[#8E8478] hover:text-[#262320] hover:bg-[#EFEBE2] px-2.5 py-1.5 rounded-full transition flex items-center gap-1 text-xs font-semibold"
                title="앱 공유하기"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                  aria-hidden="true"
                >
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
                <span className="hidden sm:inline">공유하기</span>
              </button>
              <button
                type="button"
                onClick={openProfileModal}
                className="text-[#8E8478] hover:text-[#262320] hover:bg-[#EFEBE2] px-2.5 py-1.5 rounded-full transition flex items-center gap-1 text-xs font-semibold"
                title="내 정보 관리"
              >
                <UserCog className="w-4 h-4" />
                <span className="hidden sm:inline">내 정보 관리</span>
              </button>
              <button
                type="button"
                onClick={() => setShowLogoutModal(true)}
                className="text-[#8E8478] hover:text-[#262320] hover:bg-[#EFEBE2] p-2 rounded-full transition shrink-0"
                title="로그아웃"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        {toast && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[#262320] text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-lg">
            {toast}
          </div>
        )}

        <main className="max-w-lg mx-auto p-4 space-y-4">
          {activeTab === 'today' && (
            <>
              <section className="bg-white rounded-2xl px-4 py-3.5 shadow-sm border border-[#EAE5DC] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => shiftSelectedDate(-1)}
                  className="p-1.5 rounded-full text-[#5C5349] hover:bg-[#F5F2EB] transition shrink-0"
                  title="이전 날짜"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="flex-1 flex items-center justify-center gap-2 min-w-0">
                  <div
                    className="relative text-center px-3 py-1 rounded-xl hover:bg-[#FAF9F6] transition flex flex-col items-center cursor-pointer"
                    title="클릭하여 날짜 선택"
                  >
                    <p className="text-[15px] font-bold text-[#262320] flex items-center gap-1.5 pointer-events-none whitespace-nowrap">
                      {formatKoreanDate(selectedDate)}
                      <Calendar className="w-4 h-4 text-[#C49A45]" />
                    </p>
                    <p className="text-[11px] font-semibold text-[#C49A45] mt-0.5 pointer-events-none">
                      {isSundaySelected ? '주일 설교 묵상' : '오늘의 말씀'}
                    </p>
                    <input
                      ref={dateInputRef}
                      type="date"
                      value={selectedDate}
                      max={todayStr}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        if (!nextVal) return;
                        if (nextVal > todayStr) {
                          showToast('오늘 이후의 날짜는 이동할 수 없습니다.');
                          return;
                        }
                        setSelectedDate(nextVal);
                      }}
                      aria-label="날짜 선택"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                  {selectedDate !== todayStr && (
                    <button
                      type="button"
                      onClick={() => setSelectedDate(todayStr)}
                      className="px-2.5 py-1.5 rounded-xl bg-[#FBF2DC] text-[#9A7428] text-xs font-bold hover:bg-[#F5E6C1] transition shrink-0"
                    >
                      오늘
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => shiftSelectedDate(1)}
                  disabled={isTodayOrFuture}
                  className={`p-1.5 rounded-full transition shrink-0 ${
                    isTodayOrFuture
                      ? 'text-[#D6D0C6] cursor-not-allowed'
                      : 'text-[#5C5349] hover:bg-[#F5F2EB]'
                  }`}
                  title="다음 날짜"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </section>

              <section className="bg-white rounded-3xl overflow-hidden shadow-sm border border-[#EAE5DC]">
                {todayDevotion?.videoUrl ? (
                  <a
                    href={toYoutubeWatchUrl(todayDevotion.videoUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block group"
                  >
                    <div className="w-full aspect-video bg-[#1E1C1A] relative overflow-hidden">
                      {todayVideoId ? (
                        <img
                          src={`https://img.youtube.com/vi/${todayVideoId}/hqdefault.jpg`}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = `https://img.youtube.com/vi/${todayVideoId}/mqdefault.jpg`;
                          }}
                          alt={todayDevotion.title || '오늘의 묵상 영상'}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-[#262320] text-[#B8AFA4]">
                          <Video className="w-10 h-10 opacity-60" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/35 transition flex items-center justify-center">
                        <div className="w-16 h-16 rounded-full bg-[#C49A45]/95 group-hover:bg-[#C49A45] text-white shadow-xl flex items-center justify-center transition transform group-hover:scale-105">
                          <svg
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className="w-8 h-8 ml-1"
                          >
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        </div>
                      </div>
                    </div>
                    <div className="p-4">
                      <h2 className="font-bold text-[16px] leading-snug text-[#262320] group-hover:text-[#C49A45] transition">
                        {todayDevotion.title || `${selectedDate} 묵상 말씀`}
                      </h2>
                      {todayDevotion.scripture && (
                        <p className="text-sm font-semibold text-[#5C5349] mt-1">
                          ({todayDevotion.scripture})
                        </p>
                      )}
                    </div>
                  </a>
                ) : (
                  <div className="w-full aspect-video bg-[#1E1C1A] flex flex-col items-center justify-center text-[#B8AFA4] gap-2">
                    <Video className="w-9 h-9 opacity-60" />
                    <span className="text-xs">
                      {selectedDate}에 등록된 영상이 없습니다.
                    </span>
                  </div>
                )}
              </section>

              <section className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-[15px] text-[#262320] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#C49A45]" />
                    나를 돌아보는 묵상 나눔
                  </h3>
                  {!todayMyMeditation && (
                    <button
                      type="button"
                      onClick={() => setIsPublic((v) => !v)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition ${
                        isPublic
                          ? 'bg-[#EBF7F2] border-[#BBE5D4] text-[#059669]'
                          : 'bg-gray-100 border-gray-300 text-gray-500'
                      }`}
                    >
                      {isPublic ? (
                        <Globe className="w-3.5 h-3.5" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      {isPublic ? '공개 (속교회 나눔)' : '비공개 (나만 보기)'}
                    </button>
                  )}
                </div>

                {todayMyMeditation ? (
                  <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5DFD5] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#059669]">
                        <CheckCircle2 className="w-4 h-4" />
                        오늘의 묵상을 이미 작성하셨습니다 (하루 1회)
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('my')}
                        className="text-xs font-semibold text-[#C49A45] hover:underline"
                      >
                        수정/보기
                      </button>
                    </div>
                    <p className="text-sm text-[#262320] leading-relaxed whitespace-pre-wrap">
                      {todayMyMeditation.content}
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handlePostMeditation} className="space-y-4">
                    <textarea
                      rows={9}
                      value={meditationInput}
                      onChange={(e) => setMeditationInput(e.target.value)}
                      placeholder={
                        isSundaySelected
                          ? '오늘 주일 설교 말씀을 통해 하나님께서 내게 주신 은혜를 기록해 보세요.'
                          : '오늘 말씀 속에서 느낀 하나님의 마음을 헤아려 보고, 말씀에서 발견한 자신의 모습을 성찰하며, 나누고 싶은 은혜를 기록해 보세요.'
                      }
                      className="w-full min-h-[220px] p-4 rounded-2xl bg-[#FAF9F6] border border-[#E5DFD5] focus:outline-none focus:ring-2 focus:ring-[#C49A45] focus:bg-white text-sm leading-relaxed text-[#262320] placeholder:text-[#A9A094] transition resize-y"
                    />
                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-2xl bg-[#262320] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#3A3531] shadow-sm transition"
                    >
                      <Send className="w-4 h-4 text-[#E6B873]" />
                      오늘의 묵상 올리기
                    </button>
                  </form>
                )}
              </section>
            </>
          )}

          {activeTab === 'community' && (
            <section className="space-y-4">
              <div className="bg-white rounded-2xl p-3 shadow-sm border border-[#EAE5DC] space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => shiftCommunityDate(-1)}
                    className="p-2 rounded-xl text-[#5C5349] hover:bg-[#F5F2EB] transition shrink-0"
                    title="이전 날짜"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div className="flex-1 min-w-0 flex items-center gap-2 overflow-hidden">
                    <div
                      onClick={() => handleOpenMonthPicker(communityDateInputRef)}
                      className="relative flex-1 min-w-0 bg-[#FAF9F6] border border-[#E5DFD5] rounded-2xl px-3 py-2 flex items-center justify-center hover:bg-[#F4F1EA] transition cursor-pointer"
                      title="클릭하여 날짜 선택"
                    >
                      <span className="text-sm font-semibold text-[#262320] pointer-events-none whitespace-nowrap">
                        {formatKoreanDate(communityDate)}
                      </span>
                      <Calendar className="w-4 h-4 text-[#C49A45] pointer-events-none shrink-0 absolute right-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        ref={communityDateInputRef}
                        type="date"
                        value={communityDate}
                        max={todayStr}
                        onClick={(e) => {
                          if (typeof e.currentTarget.showPicker === 'function') {
                            try {
                              e.currentTarget.showPicker();
                            } catch {
                              // ignore
                            }
                          }
                        }}
                        onChange={(e) => {
                          const nextVal = e.target.value || todayStr;
                          if (nextVal > todayStr) {
                            showToast('오늘 이후의 날짜는 이동할 수 없습니다.');
                            return;
                          }
                          setCommunityDate(nextVal);
                        }}
                        aria-label="속교회 나눔 날짜 선택"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </div>
                    {communityDate !== todayStr && (
                      <button
                        type="button"
                        onClick={() => setCommunityDate(todayStr)}
                        className="px-2.5 py-2 rounded-xl bg-[#FBF2DC] text-[#9A7428] text-xs font-bold hover:bg-[#F5E6C1] transition shrink-0"
                      >
                        오늘
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => shiftCommunityDate(1)}
                    disabled={communityDate >= todayStr}
                    className={`p-2 rounded-xl transition shrink-0 ${
                      communityDate >= todayStr
                        ? 'text-[#D6D0C6] cursor-not-allowed'
                        : 'text-[#5C5349] hover:bg-[#F5F2EB]'
                    }`}
                    title="다음 날짜"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#C49A45] ml-1 shrink-0" />
                  <div className="relative flex-1">
                    <select
                      value={cellFilter}
                      onChange={(e) => setCellFilter(e.target.value)}
                      className="w-full appearance-none bg-[#FAF9F6] border border-[#E5DFD5] rounded-2xl px-4 py-2.5 pr-10 text-sm font-semibold text-[#262320] focus:outline-none focus:ring-2 focus:ring-[#C49A45] cursor-pointer"
                    >
                      <option value="all">전체 교회 나눔 보기</option>
                      {CELL_GROUPS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <ChevronRight className="w-4 h-4 text-[#5C5349] rotate-90 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </div>

              {notices.length > 0 && (
                <div className="bg-white rounded-2xl border border-[#EAE5DC] shadow-sm overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setShowNotices((v) => !v);
                      setNoticePage(1);
                    }}
                    className="w-full px-4 py-3 flex items-center justify-between gap-2 bg-[#FBF2DC]/60 hover:bg-[#FBF2DC] transition text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-bold bg-[#C49A45] text-white px-2 py-0.5 rounded-full shrink-0">
                        공지사항
                      </span>
                      <span className="text-xs font-semibold text-[#262320] truncate">
                        {notices[0].title}
                      </span>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-[#8E8478] shrink-0 transition-transform ${
                        showNotices ? 'rotate-90' : ''
                      }`}
                    />
                  </button>

                  {showNotices && (
                    <div className="divide-y divide-[#F3EFE8] px-4 py-2 bg-white">
                      {pagedNotices.map((notice) => {
                        const isExpanded = expandedNoticeId === notice.id;
                        return (
                          <div key={notice.id} className="py-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedNoticeId(isExpanded ? null : notice.id)
                              }
                              className="w-full flex items-center justify-between gap-2 text-left py-1"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#262320] truncate">
                                  {notice.title}
                                </p>
                                <p className="text-[11px] text-[#8E8478] mt-0.5">
                                  {notice.date}
                                </p>
                              </div>
                              <ChevronRight
                                className={`w-4 h-4 text-[#8E8478] shrink-0 transition-transform ${
                                  isExpanded ? 'rotate-90' : ''
                                }`}
                              />
                            </button>
                            {isExpanded && (
                              <div className="mt-2 p-3 rounded-xl bg-[#FAF9F6] border border-[#EAE5DC] space-y-2.5">
                                {notice.imageUrl && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPopupPhoto({
                                        url: notice.imageUrl,
                                        name: notice.title,
                                      })
                                    }
                                    className="block w-full overflow-hidden rounded-xl border border-[#EAE5DC] bg-white"
                                    title="이미지 크게 보기"
                                  >
                                    <img
                                      src={notice.imageUrl}
                                      alt={notice.title}
                                      className="w-full max-h-72 object-contain mx-auto"
                                    />
                                  </button>
                                )}
                                <p className="text-xs text-[#5C5349] whitespace-pre-wrap leading-relaxed">
                                  {notice.content}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {noticeTotalPages > 1 && (
                        <div className="pt-2.5 pb-1 flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setNoticePage((p) => Math.max(1, p - 1))}
                            disabled={safeNoticePage === 1}
                            className={`px-2 py-1 rounded-lg text-xs font-semibold transition ${
                              safeNoticePage === 1
                                ? 'text-[#D6D0C6] cursor-not-allowed'
                                : 'text-[#5C5349] hover:bg-[#F5F2EB]'
                            }`}
                          >
                            이전
                          </button>
                          {Array.from(
                            { length: noticeTotalPages },
                            (_, idx) => idx + 1
                          ).map((page) => (
                            <button
                              key={page}
                              type="button"
                              onClick={() => setNoticePage(page)}
                              className={`w-7 h-7 rounded-lg text-xs font-bold transition ${
                                safeNoticePage === page
                                  ? 'bg-[#262320] text-white'
                                  : 'text-[#5C5349] hover:bg-[#F5F2EB]'
                              }`}
                            >
                              {page}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              setNoticePage((p) => Math.min(noticeTotalPages, p + 1))
                            }
                            disabled={safeNoticePage === noticeTotalPages}
                            className={`px-2 py-1 rounded-lg text-xs font-semibold transition ${
                              safeNoticePage === noticeTotalPages
                                ? 'text-[#D6D0C6] cursor-not-allowed'
                                : 'text-[#5C5349] hover:bg-[#F5F2EB]'
                            }`}
                          >
                            다음
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {publicMeditations.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center text-[#8E8478] text-sm border border-[#EAE5DC]">
                  {communityDate === todayStr
                    ? '오늘 공유된 묵상이 없습니다.'
                    : `${communityDate}에 공유된 묵상이 없습니다.`}
                </div>
              ) : (
                publicMeditations.map((item) => {
                  const r = item.reactions || {
                    amen: 0,
                    grace: 0,
                    thanks: 0,
                    praise: 0,
                  };
                  const reactedBy = item.reactedBy || {
                    amen: [],
                    grace: [],
                    thanks: [],
                    praise: [],
                  };
                  const isMine = item.userId === currentUser.uid;
                  const canDelete = isMine || isAdmin;
                  const isEditing = editingId === item.id;
                  const avatarUrl =
                    memberPhotoMap.get(item.userId) || item.authorPhoto || '';

                  return (
                    <article
                      key={item.id}
                      className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {avatarUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPopupPhoto({
                                  url: avatarUrl,
                                  name: item.authorName,
                                })
                              }
                              className="w-10 h-10 rounded-full overflow-hidden border border-[#EAE5DC] shrink-0 focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                              title={`${item.authorName}님 프로필 사진 크게 보기`}
                            >
                              <img
                                src={avatarUrl}
                                alt={`${item.authorName} 프로필`}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-[#F4EFE4] text-[#8A7348] font-bold text-sm flex items-center justify-center shrink-0">
                              {item.authorName.slice(0, 1)}
                            </div>
                          )}
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[15px] text-[#262320]">
                                {item.authorName}
                              </span>
                              <span className="text-[11px] font-medium text-[#7A7166] bg-[#F4F1EA] px-2 py-0.5 rounded-full">
                                {getCellGroupName(item.cellGroup)}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#9A9085] mt-0.5">
                              {item.date}
                            </p>
                          </div>
                        </div>

                        {!isEditing && (isMine || canDelete) && (
                          <div className="flex items-center gap-1">
                            {isMine && (
                              <button
                                type="button"
                                onClick={() => startEditMeditation(item)}
                                className="p-1.5 text-[#9A9085] hover:text-[#262320] hover:bg-[#F4F1EA] rounded-lg transition"
                                title="수정"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setMeditationToDelete(item)}
                                className="p-1.5 text-[#B4ABA0] hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                title="삭제"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="space-y-2.5">
                          <textarea
                            rows={3}
                            value={editingContent}
                            onChange={(e) => setEditingContent(e.target.value)}
                            className="w-full p-3 rounded-xl bg-[#FAF9F6] border border-[#DED8CE] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                          />
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => setEditingPublic((v) => !v)}
                              className={`text-xs px-2.5 py-1 rounded-full border ${
                                editingPublic
                                  ? 'bg-[#EBF7F2] border-[#BBE5D4] text-[#059669]'
                                  : 'bg-gray-100 border-gray-300 text-gray-500'
                              }`}
                            >
                              {editingPublic ? '공개' : '비공개'}
                            </button>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={cancelEditMeditation}
                                className="px-3 py-1 rounded-lg text-xs bg-gray-100 text-gray-600"
                              >
                                취소
                              </button>
                              <button
                                type="button"
                                onClick={() => saveEditMeditation(item.id)}
                                className="px-3 py-1 rounded-lg text-xs bg-[#262320] text-white flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                저장
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[14.5px] leading-relaxed whitespace-pre-wrap text-[#262320]">
                          {item.content}
                        </p>
                      )}

                      <div className="pt-2.5 border-t border-[#F3EFE8] grid grid-cols-4 gap-2">
                        {REACTION_BUTTONS.map((btn) => {
                          const usersForKey = Array.isArray(reactedBy[btn.key])
                            ? reactedBy[btn.key]
                            : [];
                          const isReacted = usersForKey.includes(currentUser.uid);

                          return (
                            <button
                              key={btn.key}
                              type="button"
                              onClick={() => handleReaction(item.id, btn.key)}
                              className={`flex items-center justify-center gap-1 text-xs font-semibold py-2 px-1.5 rounded-xl border transition ${
                                isReacted
                                  ? btn.activeClass
                                  : 'bg-[#FAF9F6] text-[#5C5349] border-[#EAE5DC] hover:bg-[#F2EDE4]'
                              }`}
                            >
                              {renderIcon(btn.icon, 'w-3.5 h-3.5 shrink-0')}
                              <span>{btn.label}</span>
                              <span>{r[btn.key] || 0}</span>
                            </button>
                          );
                        })}
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          )}

          {activeTab === 'my' && (
            <section className="space-y-4">
              <div className="bg-gradient-to-br from-[#2B2621] to-[#3B332B] text-white rounded-3xl p-5 shadow-md space-y-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-[#C7BCAF]">나의 이번 달 묵상 출석</p>
                    <h2 className="text-xl font-bold mt-1 flex items-center gap-2">
                      <Flame className="w-5 h-5 text-[#E6B873] fill-[#E6B873]" />
                      {streakCount}일 묵상 중
                    </h2>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                    <Award className="w-5 h-5 text-[#E6B873]" />
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1.5 text-center">
                  {recentSevenDays.map((day) => (
                    <div
                      key={day.date}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold transition ${
                          day.completed
                            ? 'bg-[#C49A45] text-white ring-2 ring-[#C49A45]/40'
                            : 'bg-white/10 text-[#BFB6AC]'
                        }`}
                      >
                        {day.completed ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          day.dayNum
                        )}
                      </div>
                      <span
                        className={`text-[11px] ${
                          day.isToday
                            ? 'text-[#E6B873] font-semibold'
                            : 'text-[#A9A094]'
                        }`}
                      >
                        {day.label}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowCalendar((v) => !v)}
                  className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-2 transition"
                >
                  <Calendar className="w-4 h-4 text-[#E6B873]" />
                  {showCalendar ? '묵상 달력 접기' : '묵상 달력 펼치기'}
                </button>
              </div>

              {showCalendar && (
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-4">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() =>
                        setCalendarMonth(
                          new Date(
                            calendarMonth.getFullYear(),
                            calendarMonth.getMonth() - 1,
                            1
                          )
                        )
                      }
                      className="p-1.5 rounded-full hover:bg-[#F5F2EB] text-[#5C5349]"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <h3 className="font-bold text-[15px] text-[#262320]">
                      {calendarMonth.getFullYear()}년{' '}
                      {calendarMonth.getMonth() + 1}월
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setCalendarMonth(
                          new Date(
                            calendarMonth.getFullYear(),
                            calendarMonth.getMonth() + 1,
                            1
                          )
                        )
                      }
                      className="p-1.5 rounded-full hover:bg-[#F5F2EB] text-[#5C5349]"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 text-center text-xs font-semibold">
                    {['주일', '월', '화', '수', '목', '금', '토'].map((w, i) => (
                      <div
                        key={w}
                        className={`py-1 ${
                          i === 0
                            ? 'text-rose-500'
                            : i === 6
                            ? 'text-blue-500'
                            : 'text-[#8E8478]'
                        }`}
                      >
                        {w}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-y-2 text-center">
                    {calendarDays.map((cell, idx) =>
                      cell ? (
                        <button
                          key={cell.dateStr}
                          type="button"
                          onClick={() => setSelectedCalendarDate(cell.dateStr)}
                          className="flex flex-col items-center justify-center py-0.5"
                        >
                          <span
                            className={`w-9 h-9 rounded-full text-xs font-semibold flex items-center justify-center transition ${
                              selectedCalendarDate === cell.dateStr
                                ? 'bg-[#C49A45] text-white font-bold shadow-sm'
                                : cell.completed
                                ? 'bg-[#FBF2DC] text-[#9A7428]'
                                : 'text-[#262320] hover:bg-[#F5F2EB]'
                            }`}
                          >
                            {cell.day}
                          </span>
                          <span
                            className={`w-1.5 h-1.5 rounded-full mt-1 ${
                              cell.completed ? 'bg-[#C49A45]' : 'bg-transparent'
                            }`}
                          />
                        </button>
                      ) : (
                        <div key={`empty-${idx}`} />
                      )
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#F3EFE8] flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#8E8478]">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#C49A45]" />
                      묵상 완료한 날
                    </span>
                    <span className="font-bold text-[#262320]">
                      이번 달 {currentMonthCount}일 묵상
                    </span>
                  </div>
                </div>
              )}

              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between px-1">
                  <h3 className="font-bold text-[15px] text-[#262320]">
                    {showCalendar && selectedCalendarDate
                      ? `${selectedCalendarDate} 묵상 (${displayedMyMeditations.length})`
                      : `내가 작성한 묵상 (${myMeditations.length})`}
                  </h3>
                  {showCalendar && selectedCalendarDate && (
                    <button
                      type="button"
                      onClick={() => setSelectedCalendarDate('')}
                      className="text-xs font-semibold text-[#C49A45] hover:underline"
                    >
                      전체 보기
                    </button>
                  )}
                </div>
                {displayedMyMeditations.length === 0 ? (
                  <div className="bg-white rounded-3xl p-8 text-center text-[#8E8478] text-sm border border-[#EAE5DC]">
                    {showCalendar && selectedCalendarDate
                      ? `${selectedCalendarDate}에 작성한 묵상이 없습니다.`
                      : '아직 작성한 묵상이 없습니다.'}
                  </div>
                ) : (
                  displayedMyMeditations.map((m) => {
                    const isEditing = editingId === m.id;
                    return (
                      <div
                        key={m.id}
                        className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#8E8478]">
                            {m.date}
                          </span>
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                                m.isPublic
                                  ? 'bg-[#EBF7F2] text-[#059669]'
                                  : 'bg-gray-100 text-gray-500'
                              }`}
                            >
                              {m.isPublic ? (
                                <Globe className="w-3 h-3" />
                              ) : (
                                <Lock className="w-3 h-3" />
                              )}
                              {m.isPublic ? '공개' : '비공개'}
                            </span>
                            {!isEditing && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEditMeditation(m)}
                                  className="p-1 text-[#9A9085] hover:text-[#262320]"
                                  title="수정"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setMeditationToDelete(m)}
                                  className="p-1 text-[#B4ABA0] hover:text-rose-500"
                                  title="삭제"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        {isEditing ? (
                          <div className="space-y-2">
                            <textarea
                              rows={3}
                              value={editingContent}
                              onChange={(e) => setEditingContent(e.target.value)}
                              className="w-full p-3 rounded-xl bg-[#FAF9F6] border border-[#DED8CE] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                            />
                            <div className="flex items-center justify-between">
                              <button
                                type="button"
                                onClick={() => setEditingPublic((v) => !v)}
                                className={`text-xs px-2.5 py-1 rounded-full border ${
                                  editingPublic
                                    ? 'bg-[#EBF7F2] border-[#BBE5D4] text-[#059669]'
                                    : 'bg-gray-100 border-gray-300 text-gray-500'
                                }`}
                              >
                                {editingPublic ? '공개' : '비공개'}
                              </button>
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={cancelEditMeditation}
                                  className="px-2.5 py-1 rounded-lg text-xs bg-gray-100 text-gray-600"
                                >
                                  취소
                                </button>
                                <button
                                  type="button"
                                  onClick={() => saveEditMeditation(m.id)}
                                  className="px-2.5 py-1 rounded-lg text-xs bg-[#262320] text-white"
                                >
                                  저장
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <p className="text-[14.5px] whitespace-pre-wrap text-[#262320] leading-relaxed">
                            {m.content}
                          </p>
                        )}
                      </div>
                    );
                  })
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

          {activeTab === 'admin' && isAdmin && (
            <section className="space-y-4">
              <div className="flex gap-1 bg-white p-1.5 rounded-2xl border border-[#EAE5DC] shadow-sm">
                {[
                  { id: 'videos', label: '영상 관리' },
                  { id: 'stats', label: '묵상 관리' },
                  { id: 'notices', label: '공지 관리' },
                  { id: 'members', label: '성도 명단' },
                  { id: 'admins', label: '관리자' },
                ].map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setAdminSubTab(sub.id)}
                    className={`flex-1 py-2 rounded-xl text-[11px] font-bold transition whitespace-nowrap ${
                      adminSubTab === sub.id
                        ? 'bg-[#262320] text-white'
                        : 'text-[#8E8478] hover:bg-[#F5F2EB]'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {adminSubTab === 'notices' && (
                <>
                  <form
                    onSubmit={handleAddNotice}
                    className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3"
                  >
                    <h3 className="font-bold text-[16px] text-[#262320] flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-[#C49A45]" />
                      공지사항 등록
                    </h3>
                    <input
                      type="text"
                      value={newNotice.title}
                      onChange={(e) =>
                        setNewNotice({ ...newNotice, title: e.target.value })
                      }
                      placeholder="공지사항 제목"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                    />
                    <textarea
                      rows={4}
                      value={newNotice.content}
                      onChange={(e) =>
                        setNewNotice({ ...newNotice, content: e.target.value })
                      }
                      placeholder="공지사항 내용을 입력해 주세요"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C49A45] resize-y"
                    />
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF9F6] hover:bg-[#F4EFE4] border border-[#E5DFD5] text-xs font-semibold text-[#5C5349] cursor-pointer transition">
                          <Camera className="w-4 h-4 text-[#C49A45]" />
                          <span>
                            {isCompressingNoticeImage
                              ? '이미지 압축 중...'
                              : newNotice.imageUrl
                              ? '이미지 변경'
                              : '이미지 첨부 (선택)'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleSelectNoticeImage(e, setNewNotice)}
                            className="hidden"
                          />
                        </label>
                        {newNotice.imageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setNewNotice((prev) => ({ ...prev, imageUrl: '' }))
                            }
                            className="text-xs font-semibold text-rose-500 hover:underline"
                          >
                            이미지 삭제
                          </button>
                        )}
                      </div>
                      {newNotice.imageUrl && (
                        <div className="rounded-2xl overflow-hidden border border-[#EAE5DC] bg-[#FAF9F6]">
                          <img
                            src={newNotice.imageUrl}
                            alt="공지 이미지 미리보기"
                            className="w-full max-h-56 object-contain mx-auto"
                          />
                        </div>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={isCompressingNoticeImage}
                      className="w-full py-3 rounded-2xl bg-[#C49A45] hover:bg-[#B08939] disabled:opacity-60 text-white text-sm font-bold transition shadow-sm"
                    >
                      공지 등록하기
                    </button>
                  </form>

                  <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3">
                    <h3 className="font-bold text-[15px] text-[#262320]">
                      등록된 공지사항 ({notices.length})
                    </h3>
                    {notices.length === 0 ? (
                      <p className="text-xs text-[#8E8478] text-center py-4">
                        등록된 공지사항이 없습니다.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {pagedAdminNotices.map((notice) => {
                          const isEditingThis = editingNoticeId === notice.id;
                          return (
                            <div
                              key={notice.id}
                              className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#EAE5DC]"
                            >
                              {isEditingThis ? (
                                <div className="space-y-2.5">
                                  <input
                                    type="text"
                                    value={editingNoticeForm.title}
                                    onChange={(e) =>
                                      setEditingNoticeForm({
                                        ...editingNoticeForm,
                                        title: e.target.value,
                                      })
                                    }
                                    placeholder="공지사항 제목"
                                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5DFD5] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                                  />
                                  <textarea
                                    rows={4}
                                    value={editingNoticeForm.content}
                                    onChange={(e) =>
                                      setEditingNoticeForm({
                                        ...editingNoticeForm,
                                        content: e.target.value,
                                      })
                                    }
                                    placeholder="공지사항 내용"
                                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5DFD5] text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C49A45] resize-y"
                                  />
                                  <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-[#F4EFE4] border border-[#E5DFD5] text-xs font-semibold text-[#5C5349] cursor-pointer transition">
                                        <Camera className="w-3.5 h-3.5 text-[#C49A45]" />
                                        <span>
                                          {isCompressingNoticeImage
                                            ? '압축 중...'
                                            : editingNoticeForm.imageUrl
                                            ? '이미지 변경'
                                            : '이미지 첨부'}
                                        </span>
                                        <input
                                          type="file"
                                          accept="image/*"
                                          onChange={(e) =>
                                            handleSelectNoticeImage(e, setEditingNoticeForm)
                                          }
                                          className="hidden"
                                        />
                                      </label>
                                      {editingNoticeForm.imageUrl && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setEditingNoticeForm((prev) => ({
                                              ...prev,
                                              imageUrl: '',
                                            }))
                                          }
                                          className="text-xs font-semibold text-rose-500 hover:underline"
                                        >
                                          이미지 삭제
                                        </button>
                                      )}
                                    </div>
                                    {editingNoticeForm.imageUrl && (
                                      <div className="rounded-xl overflow-hidden border border-[#EAE5DC] bg-white">
                                        <img
                                          src={editingNoticeForm.imageUrl}
                                          alt="수정 공지 이미지 미리보기"
                                          className="w-full max-h-48 object-contain mx-auto"
                                        />
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={cancelEditNotice}
                                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 text-gray-600 hover:bg-gray-200 transition"
                                    >
                                      취소
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isCompressingNoticeImage}
                                      onClick={() => handleSaveEditNotice(notice)}
                                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#262320] text-white hover:bg-[#3A3531] disabled:opacity-60 flex items-center gap-1 transition"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      저장
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 space-y-1 flex-1">
                                    <p className="text-xs font-bold text-[#C49A45]">
                                      {notice.date}
                                    </p>
                                    <p className="text-sm font-bold text-[#262320]">
                                      {notice.title}
                                    </p>
                                    {notice.imageUrl && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPopupPhoto({
                                            url: notice.imageUrl,
                                            name: notice.title,
                                          })
                                        }
                                        className="block w-full overflow-hidden rounded-xl border border-[#EAE5DC] bg-white my-1.5"
                                        title="이미지 크게 보기"
                                      >
                                        <img
                                          src={notice.imageUrl}
                                          alt={notice.title}
                                          className="w-full max-h-48 object-contain mx-auto"
                                        />
                                      </button>
                                    )}
                                    <p className="text-xs text-[#5C5349] whitespace-pre-wrap leading-relaxed">
                                      {notice.content}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => startEditNotice(notice)}
                                      className="p-2 text-[#8E8478] hover:text-[#262320] hover:bg-[#F5F2EB] rounded-lg transition"
                                      title="공지 수정"
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setNoticeToDelete(notice)}
                                      className="p-2 text-[#B4ABA0] hover:text-rose-500 rounded-lg transition"
                                      title="공지 삭제"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {adminNoticeTotalPages > 1 && (
                          <div className="pt-2 flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setAdminNoticePage((p) => Math.max(1, p - 1))
                              }
                              disabled={safeAdminNoticePage === 1}
                              className={`px-2 py-1 rounded-lg text-xs font-semibold transition ${
                                safeAdminNoticePage === 1
                                  ? 'text-[#D6D0C6] cursor-not-allowed'
                                  : 'text-[#5C5349] hover:bg-[#F5F2EB]'
                              }`}
                            >
                              이전
                            </button>
                            {Array.from(
                              { length: adminNoticeTotalPages },
                              (_, idx) => idx + 1
                            ).map((page) => (
                              <button
                                key={page}
                                type="button"
                                onClick={() => setAdminNoticePage(page)}
                                className={`w-7 h-7 rounded-lg text-xs font-bold transition ${
                                  safeAdminNoticePage === page
                                    ? 'bg-[#262320] text-white'
                                    : 'text-[#5C5349] hover:bg-[#F5F2EB]'
                                }`}
                              >
                                {page}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                setAdminNoticePage((p) =>
                                  Math.min(adminNoticeTotalPages, p + 1)
                                )
                              }
                              disabled={safeAdminNoticePage === adminNoticeTotalPages}
                              className={`px-2 py-1 rounded-lg text-xs font-semibold transition ${
                                safeAdminNoticePage === adminNoticeTotalPages
                                  ? 'text-[#D6D0C6] cursor-not-allowed'
                                  : 'text-[#5C5349] hover:bg-[#F5F2EB]'
                              }`}
                            >
                              다음
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}

              {adminSubTab === 'stats' && (
                <div className="space-y-4">
                  <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-[15px] text-[#262320] flex items-center gap-1.5">
                        <Download className="w-4 h-4 text-[#C49A45]" />
                        묵상 기록 Excel(CSV) 다운로드
                      </h3>
                      <button
                        type="button"
                        onClick={handleSelectAllExportDates}
                        className="text-[11px] font-bold text-[#C49A45] bg-[#FBF2DC] px-2.5 py-1 rounded-full hover:bg-[#F5E6C1] transition shrink-0"
                      >
                        전체 기간
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="min-w-0 overflow-hidden">
                        <label className="block text-[11px] font-semibold text-[#5C5349] mb-1">
                          시작일
                        </label>
                        <input
                          type="date"
                          value={exportStartDate}
                          max={todayStr}
                          onChange={(e) => setExportStartDate(e.target.value)}
                          className="block w-full min-w-0 max-w-full box-border appearance-none px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm font-semibold text-[#262320] focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                        />
                      </div>
                      <div className="min-w-0 overflow-hidden">
                        <label className="block text-[11px] font-semibold text-[#5C5349] mb-1">
                          종료일
                        </label>
                        <input
                          type="date"
                          value={exportEndDate}
                          max={todayStr}
                          onChange={(e) => setExportEndDate(e.target.value)}
                          className="block w-full min-w-0 max-w-full box-border appearance-none px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm font-semibold text-[#262320] focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadCSV}
                      className="w-full py-2.5 rounded-2xl bg-[#262320] hover:bg-[#3A3531] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
                    >
                      <Download className="w-4 h-4 text-[#E6B873]" />
                      선택 기간 Excel(CSV) 다운로드
                    </button>
                  </div>

                  <div className="flex gap-1.5 bg-white p-1.5 rounded-2xl border border-[#EAE5DC] shadow-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setStatsMode('daily');
                        setSelectedStatsCell(null);
                      }}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                        statsMode === 'daily'
                          ? 'bg-[#C49A45] text-white'
                          : 'text-[#8E8478] hover:bg-[#F5F2EB]'
                      }`}
                    >
                      일별 묵상 현황
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStatsMode('monthly');
                        setSelectedStatsCell(null);
                      }}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                        statsMode === 'monthly'
                          ? 'bg-[#C49A45] text-white'
                          : 'text-[#8E8478] hover:bg-[#F5F2EB]'
                      }`}
                    >
                      월별 묵상 보고
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStatsMode('personal');
                        setSelectedStatsCell(null);
                      }}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
                        statsMode === 'personal'
                          ? 'bg-[#C49A45] text-white'
                          : 'text-[#8E8478] hover:bg-[#F5F2EB]'
                      }`}
                    >
                      개인 묵상 현황
                    </button>
                  </div>

                  {statsMode === 'daily' ? (
                    <>
                      <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => shiftStatsDate(-1)}
                            className="p-2 rounded-xl text-[#5C5349] hover:bg-[#F5F2EB] transition shrink-0"
                            title="이전 날짜"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <div className="flex-1 min-w-0 flex items-center gap-2 overflow-hidden">
                            <div
                              onClick={() => handleOpenMonthPicker(dailyDateInputRef)}
                              className="relative flex-1 min-w-0 bg-[#FAF9F6] border border-[#E5DFD5] rounded-xl px-3 py-2 flex items-center justify-center hover:bg-[#F4F1EA] transition cursor-pointer"
                              title="클릭하여 날짜 선택"
                            >
                              <span className="text-sm font-semibold text-[#262320] pointer-events-none whitespace-nowrap">
                                {statsDate.replace(/-/g, '.')}
                              </span>
                              <Calendar className="w-4 h-4 text-[#C49A45] pointer-events-none shrink-0 absolute right-3 top-1/2 -translate-y-1/2" />
                              <input
                                ref={dailyDateInputRef}
                                type="date"
                                value={statsDate}
                                max={todayStr}
                                onChange={(e) => {
                                  const nextVal = e.target.value || todayStr;
                                  if (nextVal > todayStr) {
                                    showToast('오늘 이후의 날짜는 이동할 수 없습니다.');
                                    return;
                                  }
                                  setStatsDate(nextVal);
                                  setSelectedStatsCell(null);
                                }}
                                aria-label="일별 묵상 현황 날짜 선택"
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              />
                            </div>
                            {statsDate !== todayStr && (
                              <button
                                type="button"
                                onClick={() => {
                                  setStatsDate(todayStr);
                                  setSelectedStatsCell(null);
                                }}
                                className="px-2.5 py-2 rounded-xl bg-[#FBF2DC] text-[#9A7428] text-xs font-bold hover:bg-[#F5E6C1] transition shrink-0"
                              >
                                오늘
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => shiftStatsDate(1)}
                            disabled={statsDate >= todayStr}
                            className={`p-2 rounded-xl transition shrink-0 ${
                              statsDate >= todayStr
                                ? 'text-[#D6D0C6] cursor-not-allowed'
                                : 'text-[#5C5349] hover:bg-[#F5F2EB]'
                            }`}
                            title="다음 날짜"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="p-4 rounded-2xl bg-[#FBF2DC] text-center">
                            <p className="text-xs font-semibold text-[#7A5C1E]">
                              총 묵상 수
                            </p>
                            <p className="text-2xl font-bold text-[#9A7428] mt-1">
                              {dailyStats.total}건
                            </p>
                          </div>
                          <div className="p-4 rounded-2xl bg-[#EEF2FF] text-center">
                            <p className="text-xs font-semibold text-[#3730A3]">
                              일별 방문 수
                            </p>
                            <p className="text-2xl font-bold text-[#4F46E5] mt-1">
                              {dailyStats.visits}명
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleDownloadDailyStatsCSV}
                          className="w-full py-2.5 rounded-2xl bg-[#262320] hover:bg-[#3A3531] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
                        >
                          <Download className="w-4 h-4 text-[#E6B873]" />
                          일별 묵상 현황 Excel(CSV) 다운로드
                        </button>
                      </div>

                      <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-[15px] text-[#262320]">
                            속교회별 묵상 수
                          </h3>
                          <span className="text-[11px] text-[#8E8478]">
                            속교회를 누르면 명단이 보입니다
                          </span>
                        </div>
                        <div className="space-y-2">
                          {dailyStats.cellList.map((cell) => {
                            const isSelected = selectedStatsCell === cell.id;
                            return (
                              <div
                                key={cell.id}
                                className="rounded-2xl border border-[#EAE5DC] overflow-hidden"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedStatsCell(
                                      isSelected ? null : cell.id
                                    )
                                  }
                                  className={`w-full px-4 py-3 flex items-center justify-between text-sm transition ${
                                    isSelected
                                      ? 'bg-[#FBF2DC]/60'
                                      : 'bg-[#FAF9F6] hover:bg-[#F4EFE4]'
                                  }`}
                                >
                                  <span className="font-semibold text-[#262320]">
                                    {cell.name}
                                  </span>
                                  <span className="flex items-center gap-1.5 font-bold text-[#C49A45]">
                                    {cell.count}건
                                    <ChevronRight
                                      className={`w-4 h-4 text-[#8E8478] transition-transform ${
                                        isSelected ? 'rotate-90' : ''
                                      }`}
                                    />
                                  </span>
                                </button>

                                {isSelected && (
                                  <div className="px-4 py-3 bg-white border-t border-[#F3EFE8]">
                                    {cell.writers.length === 0 ? (
                                      <p className="text-xs text-[#8E8478]">
                                        해당 날짜에 묵상한 성도가 없습니다.
                                      </p>
                                    ) : (
                                      <div className="flex flex-wrap gap-1.5">
                                        {cell.writers.map((w) => (
                                          <span
                                            key={w.id}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4F1EA] text-xs font-semibold text-[#262320]"
                                          >
                                            {w.name}
                                            {!w.isPublic && (
                                              <Lock className="w-3 h-3 text-[#8E8478]" />
                                            )}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-bold text-[15px] text-[#262320]">
                            월간 일별 묵상 추이 (선그래프)
                          </h3>
                          <span className="text-[11px] font-semibold text-[#8E8478] shrink-0">
                            {dailyTrendChart.monthLabel} (1일~{dailyTrendChart.lastDay}일)
                          </span>
                        </div>
                        <p className="text-[11px] text-[#8E8478]">
                          기본은 전체 속교회 합계입니다 · 아래 범례를 누르면 해당 속교회 추이만 표시됩니다
                        </p>

                        {(() => {
                          const W = 560;
                          const H = 220;
                          const padL = 28;
                          const padR = 12;
                          const padT = 14;
                          const padB = 28;
                          const chartW = W - padL - padR;
                          const chartH = H - padT - padB;
                          const { days, lastDay, series, totalCounts, maxCount } = dailyTrendChart;
                          const activeSeries = highlightedLineCell
                            ? series.find((s) => s.id === highlightedLineCell)
                            : null;
                          const displayCounts = activeSeries ? activeSeries.counts : totalCounts;
                          const lineColor = activeSeries ? activeSeries.color : '#C49A45';
                          const localMax = Math.max(...displayCounts, 1);

                          const xFor = (dayIdx) =>
                            lastDay <= 1 ? padL : padL + (dayIdx / (lastDay - 1)) * chartW;
                          const yFor = (val) =>
                            padT + chartH - (val / Math.max(activeSeries ? localMax : maxCount, 1)) * chartH;
                          const yMaxVal = activeSeries ? localMax : maxCount;
                          const yTicks = Array.from(
                            new Set([0, Math.ceil(yMaxVal / 2), yMaxVal])
                          );
                          const xTicks = days.filter(
                            (d) =>
                              d === 1 ||
                              (d % 5 === 0 && !(lastDay === 31 && d === 30)) ||
                              d === lastDay
                          );
                          const points = displayCounts
                            .map((cnt, idx) => `${xFor(idx)},${yFor(cnt)}`)
                            .join(' ');

                          return (
                            <div className="w-full overflow-x-auto">
                              <svg
                                viewBox={`0 0 ${W} ${H}`}
                                className="w-full min-w-[320px] h-auto"
                                role="img"
                                aria-label="월간 일별 묵상 추이 선그래프"
                              >
                                {yTicks.map((tick) => {
                                  const y = yFor(tick);
                                  return (
                                    <g key={`y-${tick}`}>
                                      <line
                                        x1={padL}
                                        y1={y}
                                        x2={W - padR}
                                        y2={y}
                                        stroke="#EAE5DC"
                                        strokeDasharray={tick === 0 ? undefined : '3 3'}
                                      />
                                      <text
                                        x={padL - 6}
                                        y={y + 3.5}
                                        textAnchor="end"
                                        fontSize="10"
                                        fill="#8E8478"
                                      >
                                        {tick}
                                      </text>
                                    </g>
                                  );
                                })}

                                {xTicks.map((d) => {
                                  const x = xFor(d - 1);
                                  return (
                                    <text
                                      key={`x-${d}`}
                                      x={x}
                                      y={H - 8}
                                      textAnchor="middle"
                                      fontSize="10"
                                      fill="#8E8478"
                                    >
                                      {d}일
                                    </text>
                                  );
                                })}

                                <polyline
                                  fill="none"
                                  stroke={lineColor}
                                  strokeWidth={2.6}
                                  strokeLinejoin="round"
                                  strokeLinecap="round"
                                  points={points}
                                />
                                {displayCounts.map((cnt, idx) =>
                                  cnt > 0 ? (
                                    <circle
                                      key={`pt-${idx}`}
                                      cx={xFor(idx)}
                                      cy={yFor(cnt)}
                                      r={3}
                                      fill={lineColor}
                                      stroke="#FFFFFF"
                                      strokeWidth={1}
                                    />
                                  ) : null
                                )}
                              </svg>
                            </div>
                          );
                        })()}

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => setHighlightedLineCell(null)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                              !highlightedLineCell
                                ? 'bg-[#262320] border-[#262320] text-white'
                                : 'bg-[#FAF9F6] border-[#EAE5DC] text-[#5C5349] hover:bg-[#F4EFE4]'
                            }`}
                          >
                            <span className="w-2.5 h-2.5 rounded-full bg-[#C49A45] shrink-0" />
                            <span>전체 보기(합계)</span>
                            {dailyTrendChart.grandTotal > 0 && (
                              <span
                                className={
                                  !highlightedLineCell
                                    ? 'text-[#E6B873] font-normal'
                                    : 'text-[#8E8478] font-normal'
                                }
                              >
                                {dailyTrendChart.grandTotal}
                              </span>
                            )}
                          </button>
                          {dailyTrendChart.series.map((s) => {
                            const isActive = highlightedLineCell === s.id;
                            return (
                              <button
                                key={`legend-${s.id}`}
                                type="button"
                                onClick={() =>
                                  setHighlightedLineCell(isActive ? null : s.id)
                                }
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                                  isActive
                                    ? 'bg-[#FBF2DC] border-[#C49A45] text-[#262320]'
                                    : 'bg-[#FAF9F6] border-[#EAE5DC] text-[#5C5349] hover:bg-[#F4EFE4]'
                                }`}
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: s.color }}
                                />
                                <span>{s.name}</span>
                                {s.total > 0 && (
                                  <span className="text-[#8E8478] font-normal">
                                    {s.total}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  ) : statsMode === 'monthly' ? (
                    <>
                      <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => shiftStatsMonth(-1)}
                            className="p-2 rounded-xl text-[#5C5349] hover:bg-[#F5F2EB] transition shrink-0"
                            title="이전 월"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <div className="flex-1 min-w-0 flex items-center gap-2 overflow-hidden">
                            <div
                              onClick={() => handleOpenMonthPicker(monthlyMonthInputRef)}
                              className="relative flex-1 min-w-0 bg-[#FAF9F6] border border-[#E5DFD5] rounded-xl px-3 py-2 flex items-center justify-center hover:bg-[#F4F1EA] transition cursor-pointer"
                              title="클릭하여 연·월 선택"
                            >
                              <span className="text-sm font-semibold text-[#262320] pointer-events-none whitespace-nowrap">
                                {formatKoreanMonth(statsMonth)}
                              </span>
                              <Calendar className="w-4 h-4 text-[#C49A45] pointer-events-none shrink-0 absolute right-3 top-1/2 -translate-y-1/2" />
                              <input
                                ref={monthlyMonthInputRef}
                                type="month"
                                value={statsMonth}
                                max={currentMonthStr}
                                onChange={(e) => {
                                  const nextVal = e.target.value || currentMonthStr;
                                  if (nextVal > currentMonthStr) {
                                    showToast('당월 이후의 월은 이동할 수 없습니다.');
                                    return;
                                  }
                                  setStatsMonth(nextVal);
                                  setSelectedStatsCell(null);
                                }}
                                aria-label="보고 연·월 선택"
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              />
                            </div>
                            {statsMonth !== currentMonthStr && (
                              <button
                                type="button"
                                onClick={() => {
                                  setStatsMonth(currentMonthStr);
                                  setSelectedStatsCell(null);
                                }}
                                className="px-2.5 py-2 rounded-xl bg-[#FBF2DC] text-[#9A7428] text-xs font-bold hover:bg-[#F5E6C1] transition shrink-0"
                              >
                                당월
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => shiftStatsMonth(1)}
                            disabled={statsMonth >= currentMonthStr}
                            className={`p-2 rounded-xl transition shrink-0 ${
                              statsMonth >= currentMonthStr
                                ? 'text-[#D6D0C6] cursor-not-allowed'
                                : 'text-[#5C5349] hover:bg-[#F5F2EB]'
                            }`}
                            title="다음 월"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="p-4 rounded-2xl bg-[#FBF2DC] text-center">
                            <p className="text-xs font-semibold text-[#7A5C1E]">
                              총 묵상 수
                            </p>
                            <p className="text-2xl font-bold text-[#9A7428] mt-1">
                              {monthlyStats.total}건
                            </p>
                          </div>
                          <div className="p-4 rounded-2xl bg-[#EEF2FF] text-center">
                            <p className="text-xs font-semibold text-[#3730A3]">
                              월별 방문자 수
                            </p>
                            <p className="text-2xl font-bold text-[#4F46E5] mt-1">
                              {monthlyStats.visits}명
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleDownloadMonthlyStatsCSV}
                          className="w-full py-2.5 rounded-2xl bg-[#262320] hover:bg-[#3A3531] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
                        >
                          <Download className="w-4 h-4 text-[#E6B873]" />
                          월별 묵상 보고 Excel(CSV) 다운로드
                        </button>
                      </div>

                      <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-[15px] text-[#262320]">
                            속교회별 월간 누적
                          </h3>
                          <span className="text-[11px] text-[#8E8478]">
                            속교회를 누르면 명단이 보입니다
                          </span>
                        </div>
                        <div className="space-y-2">
                          {monthlyStats.cellList.map((cell) => {
                            const isSelected = selectedStatsCell === cell.id;
                            return (
                              <div
                                key={cell.id}
                                className="rounded-2xl border border-[#EAE5DC] overflow-hidden"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedStatsCell(
                                      isSelected ? null : cell.id
                                    )
                                  }
                                  className={`w-full px-4 py-3 flex items-center justify-between text-sm transition ${
                                    isSelected
                                      ? 'bg-[#FBF2DC]/60'
                                      : 'bg-[#FAF9F6] hover:bg-[#F4EFE4]'
                                  }`}
                                >
                                  <span className="font-semibold text-[#262320]">
                                    {cell.name}
                                  </span>
                                  <span className="flex items-center gap-1.5 font-bold text-[#C49A45]">
                                    {cell.count}건
                                    <ChevronRight
                                      className={`w-4 h-4 text-[#8E8478] transition-transform ${
                                        isSelected ? 'rotate-90' : ''
                                      }`}
                                    />
                                  </span>
                                </button>

                                {isSelected && (
                                  <div className="px-4 py-3 bg-white border-t border-[#F3EFE8]">
                                    {cell.writers.length === 0 ? (
                                      <p className="text-xs text-[#8E8478]">
                                        해당 월에 묵상한 성도가 없습니다.
                                      </p>
                                    ) : (
                                      <div className="flex flex-wrap gap-1.5">
                                        {cell.writers.map((w) => (
                                          <span
                                            key={w.id}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4F1EA] text-xs font-semibold text-[#262320]"
                                          >
                                            {w.name}
                                            <span className="text-[#C49A45]">
                                              {w.count}회
                                            </span>
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3.5">
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-[15px] text-[#262320]">
                            속교회별 월간 누적 그래프
                          </h3>
                          <span className="text-[11px] font-semibold text-[#8E8478]">
                            {formatKoreanMonth(statsMonth)}
                          </span>
                        </div>
                        {monthlyStats.total === 0 ? (
                          <p className="text-xs text-[#8E8478] text-center py-6">
                            해당 월에 등록된 묵상이 없습니다.
                          </p>
                        ) : (
                          <div className="space-y-2.5">
                            {(() => {
                              const maxMonthly = Math.max(
                                ...monthlyStats.cellList.map((c) => c.count),
                                1
                              );
                              return monthlyStats.cellList
                                .filter((c) => c.count > 0)
                                .sort((a, b) => b.count - a.count)
                                .map((cell) => {
                                  const pct = Math.round((cell.count / maxMonthly) * 100);
                                  return (
                                    <div key={`monthly-chart-${cell.id}`} className="space-y-1">
                                      <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-[#262320]">
                                          {cell.name}
                                        </span>
                                        <span className="font-bold text-[#059669]">
                                          {cell.count}건
                                        </span>
                                      </div>
                                      <div className="w-full h-3 bg-[#F4F1EA] rounded-full overflow-hidden">
                                        <div
                                          className="h-full bg-gradient-to-r from-[#34D399] to-[#059669] rounded-full transition-all duration-500"
                                          style={{ width: `${pct}%` }}
                                        />
                                      </div>
                                    </div>
                                  );
                                });
                            })()}
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => shiftStatsMonth(-1)}
                            className="p-2 rounded-xl text-[#5C5349] hover:bg-[#F5F2EB] transition shrink-0"
                            title="이전 월"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>
                          <div className="flex-1 min-w-0 flex items-center gap-2 overflow-hidden">
                            <div
                              onClick={() => handleOpenMonthPicker(personalMonthInputRef)}
                              className="relative flex-1 min-w-0 bg-[#FAF9F6] border border-[#E5DFD5] rounded-xl px-3 py-2 flex items-center justify-center hover:bg-[#F4F1EA] transition cursor-pointer"
                              title="클릭하여 연·월 선택"
                            >
                              <span className="text-sm font-semibold text-[#262320] pointer-events-none whitespace-nowrap">
                                {formatKoreanMonth(statsMonth)}
                              </span>
                              <Calendar className="w-4 h-4 text-[#C49A45] pointer-events-none shrink-0 absolute right-3 top-1/2 -translate-y-1/2" />
                              <input
                                ref={personalMonthInputRef}
                                type="month"
                                value={statsMonth}
                                max={currentMonthStr}
                                onChange={(e) => {
                                  const nextVal = e.target.value || currentMonthStr;
                                  if (nextVal > currentMonthStr) {
                                    showToast('당월 이후의 월은 이동할 수 없습니다.');
                                    return;
                                  }
                                  setStatsMonth(nextVal);
                                  setSelectedStatsCell(null);
                                }}
                                aria-label="보고 연·월 선택"
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                              />
                            </div>
                            {statsMonth !== currentMonthStr && (
                              <button
                                type="button"
                                onClick={() => {
                                  setStatsMonth(currentMonthStr);
                                  setSelectedStatsCell(null);
                                }}
                                className="px-2.5 py-2 rounded-xl bg-[#FBF2DC] text-[#9A7428] text-xs font-bold hover:bg-[#F5E6C1] transition shrink-0"
                              >
                                당월
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => shiftStatsMonth(1)}
                            disabled={statsMonth >= currentMonthStr}
                            className={`p-2 rounded-xl transition shrink-0 ${
                              statsMonth >= currentMonthStr
                                ? 'text-[#D6D0C6] cursor-not-allowed'
                                : 'text-[#5C5349] hover:bg-[#F5F2EB]'
                            }`}
                            title="다음 월"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="p-3.5 rounded-2xl bg-[#FBF2DC] text-center">
                            <p className="text-[11px] font-semibold text-[#7A5C1E]">
                              총 묵상 수
                            </p>
                            <p className="text-lg font-bold text-[#9A7428] mt-1">
                              {monthlyStats.total}건
                            </p>
                          </div>
                          <div className="p-3.5 rounded-2xl bg-[#EBF7F2] text-center">
                            <p className="text-[11px] font-semibold text-[#047857]">
                              참여 인원
                            </p>
                            <p className="text-lg font-bold text-[#059669] mt-1">
                              {monthlyStats.participants}명
                            </p>
                          </div>
                          <div className="p-3.5 rounded-2xl bg-[#EEF2FF] text-center">
                            <p className="text-[11px] font-semibold text-[#3730A3]">
                              월별 방문자 수
                            </p>
                            <p className="text-lg font-bold text-[#4F46E5] mt-1">
                              {monthlyStats.visits}명
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleDownloadPersonalStatsCSV}
                          className="w-full py-2.5 rounded-2xl bg-[#262320] hover:bg-[#3A3531] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
                        >
                          <Download className="w-4 h-4 text-[#E6B873]" />
                          개인 묵상 현황 Excel(CSV) 다운로드
                        </button>
                      </div>

                      <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-bold text-[15px] text-[#262320]">
                            성도별 묵상 현황 ({personalMonthlyStats.length}명)
                          </h3>
                          <div className="flex gap-1 bg-[#F5F2EB] p-1 rounded-xl shrink-0">
                            <button
                              type="button"
                              onClick={() => setPersonalSortMode('name')}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                                personalSortMode === 'name'
                                  ? 'bg-[#262320] text-white'
                                  : 'text-[#8E8478] hover:text-[#262320]'
                              }`}
                            >
                              가나다순
                            </button>
                            <button
                              type="button"
                              onClick={() => setPersonalSortMode('cell')}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                                personalSortMode === 'cell'
                                  ? 'bg-[#262320] text-white'
                                  : 'text-[#8E8478] hover:text-[#262320]'
                              }`}
                            >
                              속교회별
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-[#8E8478]">
                          이름을 누르면 해당 월 묵상 기록이 보입니다
                        </p>
                        {personalMonthlyStats.length === 0 ? (
                          <p className="text-xs text-[#8E8478] text-center py-4">
                            검색 결과가 없습니다.
                          </p>
                        ) : personalSortMode === 'name' ? (
                          <div className="space-y-2">
                            {personalMonthlyStats.map((person) => {
                              const isSelected = selectedPersonalUserId === person.uid;
                              return (
                                <div
                                  key={person.uid}
                                  className="rounded-2xl border border-[#EAE5DC] overflow-hidden"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedPersonalUserId(
                                        isSelected ? null : person.uid
                                      )
                                    }
                                    className={`w-full px-4 py-3 flex items-center justify-between text-sm transition ${
                                      isSelected
                                        ? 'bg-[#FBF2DC]/60'
                                        : 'bg-[#FAF9F6] hover:bg-[#F4EFE4]'
                                    }`}
                                  >
                                    <div className="text-left min-w-0">
                                      <span className="font-semibold text-[#262320]">
                                        {person.name}
                                      </span>
                                      <span className="text-xs text-[#8E8478] ml-1.5">
                                        · {getCellGroupName(person.cellGroup)}
                                      </span>
                                    </div>
                                    <span className="flex items-center gap-1.5 font-bold text-[#C49A45] shrink-0">
                                      {person.count}회
                                      <ChevronRight
                                        className={`w-4 h-4 text-[#8E8478] transition-transform ${
                                          isSelected ? 'rotate-90' : ''
                                        }`}
                                      />
                                    </span>
                                  </button>

                                  {isSelected && (
                                    <div className="px-4 py-3 bg-white border-t border-[#F3EFE8] space-y-2">
                                      <p className="text-xs font-bold text-[#5C5349]">
                                        {formatKoreanMonth(statsMonth)} 총{' '}
                                        <span className="text-[#C49A45]">
                                          {person.count}회
                                        </span>{' '}
                                        묵상
                                      </p>
                                      {person.dates.length === 0 ? (
                                        <p className="text-xs text-[#8E8478]">
                                          해당 월에 작성한 묵상이 없습니다.
                                        </p>
                                      ) : (
                                        <div className="flex flex-wrap gap-1.5">
                                          {person.dates.map((m) => (
                                            <span
                                              key={m.id}
                                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4F1EA] text-xs font-semibold text-[#262320]"
                                            >
                                              {formatKoreanDate(m.date)}
                                              {!m.isPublic && (
                                                <Lock className="w-3 h-3 text-[#8E8478]" />
                                              )}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {groupedPersonalStatsByCell.map((group) => (
                              <div
                                key={group.id}
                                className="rounded-2xl border border-[#EAE5DC] overflow-hidden"
                              >
                                <div className="px-4 py-2 bg-[#FAF9F6] border-b border-[#F3EFE8] flex items-center justify-between">
                                  <span className="text-xs font-bold text-[#262320]">
                                    {group.name}
                                  </span>
                                  <span className="text-xs font-bold text-[#C49A45]">
                                    {group.members.length}명
                                  </span>
                                </div>
                                <div className="divide-y divide-[#F3EFE8]">
                                  {group.members.map((person) => {
                                    const isSelected = selectedPersonalUserId === person.uid;
                                    return (
                                      <div key={person.uid}>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setSelectedPersonalUserId(
                                              isSelected ? null : person.uid
                                            )
                                          }
                                          className={`w-full px-4 py-3 flex items-center justify-between text-sm transition ${
                                            isSelected
                                              ? 'bg-[#FBF2DC]/60'
                                              : 'bg-white hover:bg-[#FAF9F6]'
                                          }`}
                                        >
                                          <span className="font-semibold text-[#262320]">
                                            {person.name}
                                          </span>
                                          <span className="flex items-center gap-1.5 font-bold text-[#C49A45] shrink-0">
                                            {person.count}회
                                            <ChevronRight
                                              className={`w-4 h-4 text-[#8E8478] transition-transform ${
                                                isSelected ? 'rotate-90' : ''
                                              }`}
                                            />
                                          </span>
                                        </button>

                                        {isSelected && (
                                          <div className="px-4 py-3 bg-[#FAF9F6]/60 border-t border-[#F3EFE8] space-y-2">
                                            <p className="text-xs font-bold text-[#5C5349]">
                                              {formatKoreanMonth(statsMonth)} 총{' '}
                                              <span className="text-[#C49A45]">
                                                {person.count}회
                                              </span>{' '}
                                              묵상
                                            </p>
                                            {person.dates.length === 0 ? (
                                              <p className="text-xs text-[#8E8478]">
                                                해당 월에 작성한 묵상이 없습니다.
                                              </p>
                                            ) : (
                                              <div className="flex flex-wrap gap-1.5">
                                                {person.dates.map((m) => (
                                                  <span
                                                    key={m.id}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#EAE5DC] text-xs font-semibold text-[#262320]"
                                                  >
                                                    {formatKoreanDate(m.date)}
                                                    {!m.isPublic && (
                                                      <Lock className="w-3 h-3 text-[#8E8478]" />
                                                    )}
                                                  </span>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {adminSubTab === 'videos' && (
                <>
                  <form
                    onSubmit={handleAddDevotion}
                    className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3.5 overflow-hidden"
                  >
                    <h3 className="font-bold text-[16px] text-[#262320] flex items-center gap-1.5">
                      <Plus className="w-4 h-4 text-[#C49A45]" />
                      묵상 영상 등록
                    </h3>
                    <div className="min-w-0 overflow-hidden">
                      <label className="block text-xs font-semibold text-[#5C5349] mb-1">
                        공개 날짜 (오전 6시 자동 오픈)
                      </label>
                      <input
                        type="date"
                        value={newDevotion.date}
                        onChange={(e) =>
                          setNewDevotion({ ...newDevotion, date: e.target.value })
                        }
                        className="block w-full min-w-0 max-w-full box-border appearance-none px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                      />
                    </div>
                    <div className="min-w-0 overflow-hidden">
                      <label className="block text-xs font-semibold text-[#5C5349] mb-1">
                        유튜브 영상 주소
                      </label>
                      <input
                        type="text"
                        placeholder="https://www.youtube.com/watch?v=..."
                        value={newDevotion.videoUrl}
                        onChange={(e) =>
                          setNewDevotion({
                            ...newDevotion,
                            videoUrl: e.target.value,
                          })
                        }
                        className="block w-full min-w-0 max-w-full box-border px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isRegisteringVideo}
                      className="w-full py-3 rounded-2xl bg-[#C49A45] hover:bg-[#B08939] disabled:opacity-60 text-white text-sm font-bold transition shadow-sm"
                    >
                      {isRegisteringVideo ? '영상 정보 불러오는 중...' : '영상 등록하기'}
                    </button>
                  </form>

                  <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3">
                    <h3 className="font-bold text-[15px] text-[#262320]">
                      등록된 묵상 영상 목록
                    </h3>
                    <div className="space-y-2.5">
                      {devotions
                        .slice()
                        .sort((a, b) => (a.date < b.date ? 1 : -1))
                        .map((dev) => (
                          <div
                            key={dev.id}
                            className="p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#EAE5DC] flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#C49A45] flex items-center gap-1.5">
                                <span>{dev.date}</span>
                                {!isDevotionOpened(dev.date) && (
                                  <span className="text-[10px] font-semibold bg-[#FBF2DC] text-[#9A7428] px-1.5 py-0.5 rounded-full">
                                    06:00 예약
                                  </span>
                                )}
                              </p>
                              <p className="text-xs font-semibold text-[#262320] truncate mt-0.5">
                                {dev.title || dev.videoUrl || '등록된 주소 없음'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteDevotion(dev.id)}
                              className="p-2 text-[#B4ABA0] hover:text-rose-500 rounded-lg transition shrink-0"
                              title="영상 삭제"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                </>
              )}

              {adminSubTab === 'members' && (
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-[15px] text-[#262320]">
                      가입 성도 명단 ({filteredMembers.length}명)
                    </h3>
                    <div className="flex gap-1 bg-[#F5F2EB] p-1 rounded-xl shrink-0">
                      <button
                        type="button"
                        onClick={() => setMemberSortMode('name')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                          memberSortMode === 'name'
                            ? 'bg-[#262320] text-white'
                            : 'text-[#8E8478] hover:text-[#262320]'
                        }`}
                      >
                        가나다순
                      </button>
                      <button
                        type="button"
                        onClick={() => setMemberSortMode('cell')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                          memberSortMode === 'cell'
                            ? 'bg-[#262320] text-white'
                            : 'text-[#8E8478] hover:text-[#262320]'
                        }`}
                      >
                        속교회별
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-[#A9A094] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="이름, 아이디, 생년월일, 속교회 검색..."
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                    />
                  </div>
                  {filteredMembers.length === 0 ? (
                    <p className="text-xs text-[#8E8478] text-center py-4">
                      검색 결과가 없습니다.
                    </p>
                  ) : memberSortMode === 'name' ? (
                    <div className="divide-y divide-[#F3EFE8]">
                      {filteredMembers.map((m) => (
                        <div
                          key={m.uid}
                          className="py-3 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {m.photoUrl ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setPopupPhoto({ url: m.photoUrl, name: m.name })
                                }
                                className="w-10 h-10 rounded-full overflow-hidden border border-[#EAE5DC] shrink-0 focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                                title={`${m.name}님 프로필 사진 크게 보기`}
                              >
                                <img
                                  src={m.photoUrl}
                                  alt={`${m.name} 프로필`}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-[#F4EFE4] text-[#8A7348] font-bold text-sm flex items-center justify-center shrink-0">
                                {(m.name || '?').slice(0, 1)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-sm text-[#262320]">
                                {m.name}{' '}
                                <span className="text-xs font-normal text-[#8E8478]">
                                  · {getCellGroupName(m.cellGroup)}
                                </span>
                              </p>
                              <p className="text-xs text-[#8E8478] truncate">
                                아이디: {m.loginId || m.email || '-'} · 생년월일: {m.birthDate || '-'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditMemberModal(m)}
                              className="p-2 text-[#8E8478] hover:text-[#262320] hover:bg-[#F5F2EB] rounded-lg transition"
                              title="성도 정보 수정"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            {!isSuperAdminAccount(m) && (
                              <button
                                type="button"
                                onClick={() => setMemberToDelete(m)}
                                className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                                title="성도 탈퇴/삭제"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {groupedMembersByCell.map((group) => (
                        <div
                          key={group.id}
                          className="rounded-2xl border border-[#EAE5DC] overflow-hidden"
                        >
                          <div className="px-4 py-2 bg-[#FAF9F6] border-b border-[#F3EFE8] flex items-center justify-between">
                            <span className="text-xs font-bold text-[#262320]">
                              {group.name}
                            </span>
                            <span className="text-xs font-bold text-[#C49A45]">
                              {group.members.length}명
                            </span>
                          </div>
                          <div className="divide-y divide-[#F3EFE8] px-4">
                            {group.members.map((m) => (
                              <div
                                key={m.uid}
                                className="py-2.5 flex items-center justify-between gap-2"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  {m.photoUrl ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPopupPhoto({ url: m.photoUrl, name: m.name })
                                      }
                                      className="w-9 h-9 rounded-full overflow-hidden border border-[#EAE5DC] shrink-0 focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                                      title={`${m.name}님 프로필 사진 크게 보기`}
                                    >
                                      <img
                                        src={m.photoUrl}
                                        alt={`${m.name} 프로필`}
                                        className="w-full h-full object-cover"
                                      />
                                    </button>
                                  ) : (
                                    <div className="w-9 h-9 rounded-full bg-[#F4EFE4] text-[#8A7348] font-bold text-xs flex items-center justify-center shrink-0">
                                      {(m.name || '?').slice(0, 1)}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <p className="font-semibold text-sm text-[#262320]">
                                      {m.name}
                                    </p>
                                    <p className="text-xs text-[#8E8478] truncate">
                                      아이디: {m.loginId || m.email || '-'} · 생년월일: {m.birthDate || '-'}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openEditMemberModal(m)}
                                    className="p-2 text-[#8E8478] hover:text-[#262320] hover:bg-[#F5F2EB] rounded-lg transition"
                                    title="성도 정보 수정"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  {!isSuperAdminAccount(m) && (
                                    <button
                                      type="button"
                                      onClick={() => setMemberToDelete(m)}
                                      className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition"
                                      title="성도 탈퇴/삭제"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {adminSubTab === 'admins' && (
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#EAE5DC] space-y-3.5">
                  <h3 className="font-bold text-[15px] text-[#262320]">
                    관리자 명단 관리 ({adminList.length}명)
                  </h3>
                  <form onSubmit={handleAddAdmin} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="추가할 아이디 입력"
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-[#262320] text-white text-sm font-bold hover:bg-[#3A3531] transition shrink-0"
                    >
                      부여
                    </button>
                  </form>
                  <div className="space-y-2">
                    {adminList.map((a) => (
                      <div
                        key={a.email}
                        className="px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#EAE5DC] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-[#262320]">
                            {a.name}{' '}
                            <span className="text-xs font-normal text-[#8E8478]">
                              ·{' '}
                              {a.cellGroup === '-'
                                ? '미등록'
                                : getCellGroupName(a.cellGroup)}
                            </span>
                          </p>
                          <p className="text-xs text-[#8E8478] truncate">
                            {a.email}
                          </p>
                        </div>
                        {a.isSuper ? (
                          <span className="text-xs font-bold text-[#C49A45] shrink-0">
                            최고 관리자
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRemoveAdmin(a.email)}
                            className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition shrink-0"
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

        <nav className="fixed bottom-0 left-0 right-0 bg-[#FCFBF8] border-t border-[#EAE5DC] px-2 py-2.5 z-20">
          <div className="max-w-lg mx-auto flex justify-around">
            {[
              { id: 'today', label: '오늘의 묵상', icon: BookOpen },
              { id: 'community', label: '속교회 나눔', icon: Users },
              { id: 'my', label: '나의 묵상', icon: Calendar },
              ...(isAdmin
                ? [{ id: 'admin', label: '관리자', icon: Settings }]
                : []),
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center gap-1 px-3 py-1 rounded-xl text-[11px] transition ${
                    active ? 'text-[#C49A45] font-bold' : 'text-[#8E8478]'
                  }`}
                >
                  {renderIcon(tab.icon, 'w-5 h-5')}
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* 프로필 사진 확대 팝업 */}
        {popupPhoto && (
          <div
            onClick={() => setPopupPhoto(null)}
            className="fixed inset-0 z-[60] bg-black/80 flex flex-col items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-lg w-full flex flex-col items-center gap-3"
            >
              <button
                type="button"
                onClick={() => setPopupPhoto(null)}
                className="self-end w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
                title="닫기"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={popupPhoto.url}
                alt={`${popupPhoto.name} 이미지`}
                className="max-w-full max-h-[78vh] w-auto h-auto rounded-2xl object-contain shadow-2xl border-2 border-white/20 bg-black/40"
              />
              <p className="text-white text-sm font-semibold">{popupPhoto.name}</p>
            </div>
          </div>
        )}

        {/* 로그아웃 확인 모달 */}
        {showLogoutModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2 text-[#262320] font-bold">
                  <LogOut className="w-5 h-5 text-[#C49A45]" />
                  <span>로그아웃 하시겠습니까?</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLogoutModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                  title="닫기"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed">
                다시 로그인하시면 작성하신 묵상과 출석 기록을 그대로 이어서 보실 수 있습니다.
              </p>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogoutModal(false)}
                  className="flex-1 py-2.5 rounded-2xl bg-gray-100 text-gray-700 text-sm font-semibold"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowLogoutModal(false);
                    setCurrentUser(null);
                  }}
                  className="flex-1 py-2.5 rounded-2xl bg-[#262320] text-white text-sm font-semibold hover:bg-[#3A3531] transition"
                >
                  로그아웃
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 회원 탈퇴 경고 모달 */}
        {showWithdrawModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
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
                  className="flex-1 py-2.5 rounded-2xl bg-gray-100 text-gray-700 text-sm font-semibold"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleConfirmWithdraw}
                  className="flex-1 py-2.5 rounded-2xl bg-rose-600 text-white text-sm font-semibold"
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
            <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center gap-2 text-rose-600 font-bold">
                <AlertTriangle className="w-5 h-5" />
                <span>성도 탈퇴/삭제 확인</span>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed">
                <strong>{memberToDelete.name}</strong> ({memberToDelete.email})님의
                정보와 작성한 묵상 글을 모두 삭제하시겠습니까?
              </p>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMemberToDelete(null)}
                  className="flex-1 py-2.5 rounded-2xl bg-gray-100 text-gray-700 text-sm font-semibold"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteMember}
                  className="flex-1 py-2.5 rounded-2xl bg-rose-600 text-white text-sm font-semibold"
                >
                  삭제하기
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 관리자 성도 정보 수정 모달 */}
        {memberToEdit && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#262320] font-bold">
                  <Pencil className="w-4 h-4 text-[#C49A45]" />
                  <span>성도 정보 수정</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMemberToEdit(null)}
                  className="text-gray-400 hover:text-gray-600"
                  title="닫기"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSaveMemberEdit} className="space-y-3.5">
                {/* 프로필 사진 변경/삭제 */}
                <div className="flex flex-col items-center gap-2 pb-1">
                  <div className="relative">
                    <label className="w-20 h-20 rounded-full bg-[#F4F1EA] border-2 border-dashed border-[#D6CEBF] flex items-center justify-center overflow-hidden cursor-pointer hover:border-[#C49A45] transition">
                      {editMemberForm.photoUrl ? (
                        <img
                          src={editMemberForm.photoUrl}
                          alt="성도 프로필 미리보기"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center text-[#8C7A6B]">
                          <Camera className="w-6 h-6" />
                          <span className="text-[10px] mt-0.5 font-medium">
                            사진 추가
                          </span>
                        </div>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleSelectPhoto(e, setEditMemberForm)}
                        className="hidden"
                      />
                    </label>
                    {editMemberForm.photoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditMemberForm((prev) => ({ ...prev, photoUrl: '' }))
                        }
                        className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#262320] text-white flex items-center justify-center shadow"
                        title="사진 삭제"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#8C7A6B]">
                    {isCompressingPhoto
                      ? '사진 압축 중...'
                      : '사진 클릭 시 변경 (320×320 자동 압축)'}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5C5349] mb-1">
                    이름
                  </label>
                  <input
                    type="text"
                    value={editMemberForm.name}
                    onChange={(e) =>
                      setEditMemberForm({
                        ...editMemberForm,
                        name: e.target.value,
                      })
                    }
                    placeholder="성함을 입력해 주세요"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C5349] mb-1">
                    아이디
                  </label>
                  <input
                    type="text"
                    value={editMemberForm.email}
                    onChange={(e) =>
                      setEditMemberForm({
                        ...editMemberForm,
                        email: e.target.value,
                      })
                    }
                    placeholder="아이디를 입력해 주세요"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C5349] mb-1">
                    소속 속교회
                  </label>
                  <select
                    value={editMemberForm.cellGroup}
                    onChange={(e) =>
                      setEditMemberForm({
                        ...editMemberForm,
                        cellGroup: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                  >
                    {CELL_GROUPS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setMemberToEdit(null)}
                    className="flex-1 py-2.5 rounded-2xl bg-gray-100 text-gray-700 text-sm font-semibold"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={isCompressingPhoto}
                    className="flex-1 py-2.5 rounded-2xl bg-[#262320] text-white text-sm font-semibold hover:bg-[#3A3531] disabled:opacity-60 transition"
                  >
                    저장하기
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 묵상 삭제 확인 모달 */}
        {meditationToDelete && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center gap-2 text-rose-600 font-bold">
                <AlertTriangle className="w-5 h-5" />
                <span>묵상 삭제 확인</span>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed">
                {meditationToDelete.date}에 작성한{' '}
                {meditationToDelete.userId !== currentUser.uid
                  ? `${meditationToDelete.authorName}님의 `
                  : '이 '}
                묵상 기록을 삭제하시겠습니까?
              </p>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMeditationToDelete(null)}
                  className="flex-1 py-2.5 rounded-2xl bg-gray-100 text-gray-700 text-sm font-semibold"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteMeditation}
                  className="flex-1 py-2.5 rounded-2xl bg-rose-600 text-white text-sm font-semibold"
                >
                  삭제하기
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 공지사항 삭제 확인 모달 */}
        {noticeToDelete && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4">
              <div className="flex items-center gap-2 text-rose-600 font-bold">
                <AlertTriangle className="w-5 h-5" />
                <span>공지사항 삭제 확인</span>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed">
                <strong>{noticeToDelete.title}</strong>
                <br />
                이 공지사항을 정말 삭제하시겠습니까?
              </p>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNoticeToDelete(null)}
                  className="flex-1 py-2.5 rounded-2xl bg-gray-100 text-gray-700 text-sm font-semibold"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const targetId = noticeToDelete.id;
                    setNoticeToDelete(null);
                    await handleDeleteNotice(targetId);
                  }}
                  className="flex-1 py-2.5 rounded-2xl bg-rose-600 text-white text-sm font-semibold"
                >
                  삭제하기
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 내 정보 관리 모달 */}
        {showProfileModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#262320] font-bold">
                  <UserCog className="w-5 h-5 text-[#C49A45]" />
                  <span>내 정보 관리</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                  title="닫기"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!profileVerified ? (
                <form onSubmit={handleVerifyProfilePassword} className="space-y-3.5">
                  <p className="text-xs text-[#5C5349] leading-relaxed">
                    개인정보 보호를 위해 현재 비밀번호를 입력해 주세요.
                  </p>
                  <div>
                    <label className="block text-xs font-semibold text-[#5C5349] mb-1">
                      현재 비밀번호
                    </label>
                    <input
                      type="password"
                      value={profilePasswordCheck}
                      onChange={(e) => setProfilePasswordCheck(e.target.value)}
                      placeholder="비밀번호를 입력해 주세요"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                      autoFocus
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowProfileModal(false)}
                      className="flex-1 py-2.5 rounded-2xl bg-gray-100 text-gray-700 text-sm font-semibold"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-2xl bg-[#262320] text-white text-sm font-semibold hover:bg-[#3A3531] transition"
                    >
                      확인
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSaveProfile} className="space-y-3.5">
                  {/* 프로필 사진 수정/삭제 */}
                  <div className="flex flex-col items-center gap-2 pb-1">
                    <div className="relative">
                      <label className="w-20 h-20 rounded-full bg-[#F4F1EA] border-2 border-dashed border-[#D6CEBF] flex items-center justify-center overflow-hidden cursor-pointer hover:border-[#C49A45] transition">
                        {profileForm.photoUrl ? (
                          <img
                            src={profileForm.photoUrl}
                            alt="프로필 미리보기"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="flex flex-col items-center text-[#8C7A6B]">
                            <Camera className="w-6 h-6" />
                            <span className="text-[10px] mt-0.5 font-medium">
                              사진 추가
                            </span>
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleSelectPhoto(e, setProfileForm)}
                          className="hidden"
                        />
                      </label>
                      {profileForm.photoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setProfileForm((prev) => ({ ...prev, photoUrl: '' }))
                          }
                          className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#262320] text-white flex items-center justify-center shadow"
                          title="사진 삭제"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-[#8C7A6B]">
                      {isCompressingPhoto
                        ? '사진 압축 중...'
                        : '사진 클릭 시 변경 (320×320 자동 압축)'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5C5349] mb-1">
                      이름
                    </label>
                    <input
                      type="text"
                      value={profileForm.name}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, name: e.target.value })
                      }
                      placeholder="성함을 입력해 주세요"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5C5349] mb-1">
                      아이디
                    </label>
                    <input
                      type="text"
                      value={profileForm.email}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, email: e.target.value })
                      }
                      placeholder="아이디를 입력해 주세요"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#5C5349] mb-1">
                      소속 속교회
                    </label>
                    <select
                      value={profileForm.cellGroup}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          cellGroup: e.target.value,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                    >
                      {CELL_GROUPS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pt-2 border-t border-[#F3EFE8] space-y-3">
                    <p className="text-xs font-bold text-[#262320]">
                      비밀번호 변경 (변경 시에만 입력)
                    </p>
                    <div>
                      <label className="block text-xs font-semibold text-[#5C5349] mb-1">
                        새 비밀번호 (4자리 이상)
                      </label>
                      <input
                        type="password"
                        value={profileForm.newPassword}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            newPassword: e.target.value,
                          })
                        }
                        placeholder="새 비밀번호 입력"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                      />
                      {profileForm.newPassword &&
                        profileForm.newPassword.length < 4 && (
                          <p className="mt-1 text-xs font-medium text-red-600">
                            비밀번호는 4자리 이상 입력해 주세요.
                          </p>
                        )}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5C5349] mb-1">
                        새 비밀번호 확인
                      </label>
                      <input
                        type="password"
                        value={profileForm.newPasswordConfirm}
                        onChange={(e) =>
                          setProfileForm({
                            ...profileForm,
                            newPasswordConfirm: e.target.value,
                          })
                        }
                        placeholder="새 비밀번호 다시 입력"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]"
                      />
                      {profileForm.newPasswordConfirm &&
                        profileForm.newPassword !==
                          profileForm.newPasswordConfirm && (
                          <p className="mt-1 text-xs font-medium text-red-600">
                            새 비밀번호가 일치하지 않습니다.
                          </p>
                        )}
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowProfileModal(false)}
                      className="flex-1 py-2.5 rounded-2xl bg-gray-100 text-gray-700 text-sm font-semibold"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      disabled={isCompressingPhoto}
                      className="flex-1 py-2.5 rounded-2xl bg-[#262320] text-white text-sm font-semibold hover:bg-[#3A3531] disabled:opacity-60 transition"
                    >
                      저장하기
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
