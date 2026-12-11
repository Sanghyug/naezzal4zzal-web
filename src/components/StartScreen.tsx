import { Capacitor } from "@capacitor/core";
import { useState } from "react";
import InstallGuide from "./InstallGuide";
import { useInstallApp } from "../lib/useInstallApp";
import type { ReactNode, Ref } from "react";

type StartScreenProps = {
  onCameraClick: () => void;
  onUploadClick: () => void;
  onGalleryClick: () => void;
  onShareAppClick: () => void;
  inviteMessage?: string;
  inviteGuest?: boolean;
  accountRef?: Ref<HTMLDivElement>;
  footer?: ReactNode;
  fullscreenAvailable?: boolean;
  fullscreen?: boolean;
  onFullscreenClick?: () => void;
  fullscreenNotice?: string;
};

function StartScreen({
  onCameraClick,
  onUploadClick,
  onGalleryClick,
  onShareAppClick,
  inviteMessage,
  inviteGuest,
  accountRef,
  footer,
  fullscreenAvailable,
  fullscreen,
  onFullscreenClick,
  fullscreenNotice,
}: StartScreenProps) {
  const { installed, install } = useInstallApp();
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const handleInstallApp = async () => {
    if (installed || !(await install())) setShowInstallGuide(true);
  };

  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(to bottom, #fff1f5, #ffe4ec)",
        padding: "32px 18px 56px",
        boxSizing: "border-box",
        fontFamily: "sans-serif",
      }}
    >
      <div
        className="nz-home-card"
        style={{
          backgroundColor: "rgba(255,255,255,0.94)",
          backdropFilter: "blur(8px)",
          borderRadius: "32px",
          padding: "28px 24px 26px",
          width: "100%",
          maxWidth: "420px",
          boxShadow: "0 14px 42px rgba(0,0,0,0.10)",
          textAlign: "center",
        }}
      >
        <img
          src="/main-logo.png"
          alt="내짤4짤"
          style={{
            width: "150px",
            maxWidth: "62%",
            marginBottom: "0px",
            userSelect: "none",
            pointerEvents: "none",
          }}
        />

        <img
          src="/title-logo.png"
          alt="내짤4짤"
          style={{
            width: "230px",
            maxWidth: "86%",
            marginTop: "-4px",
            marginBottom: "4px",
            userSelect: "none",
            pointerEvents: "none",
          }}
        />

        <p
          style={{
            marginTop: "14px",
            marginBottom: 0,
            fontSize: "17px",
            lineHeight: 1.65,
            color: "#666",
            fontWeight: 500,
          }}
        >
          네 컷의 추억을
          <br />
          움직이는 짤로 간직해보세요 ✨
        </p>

        {accountRef && <div className="nz-home-account" ref={accountRef} />}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            marginTop: accountRef ? "14px" : "28px",
          }}
        >
          <button
            onClick={() => {
              const isMobile = /Android|iPhone|iPad|iPod/i.test(
                navigator.userAgent,
              );

              if (!isMobile) {
                alert(
                  "사진 찍기 기능은 스마트폰에서 사용할 수 있어요.\nPC에서는 '불러오기'를 이용해주세요.",
                );
                return;
              }

              onCameraClick();
            }}
            style={{
              width: "100%",
              padding: "17px",
              borderRadius: "18px",
              border: "none",
              background: "linear-gradient(to right, #ff5a93, #ff4f87)",
              color: "white",
              fontSize: "18px",
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: "0 10px 24px rgba(255,79,135,0.35)",
            }}
          >
            📸 사진 찍기
          </button>

          <button
            onClick={onUploadClick}
            style={{
              width: "100%",
              padding: "16px",
              borderRadius: "18px",
              border: "2px solid #ff4f87",
              backgroundColor: "white",
              color: "#ff4f87",
              fontSize: "18px",
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: "0 6px 18px rgba(255,79,135,0.10)",
            }}
          >
            🖼️ 불러오기
          </button>

          <button
            onClick={onGalleryClick}
            style={{
              width: "100%",
              padding: "16px",
              borderRadius: "18px",
              border: "2px solid #d9b8ff",
              backgroundColor: "#fbf7ff",
              color: "#a26be8",
              fontSize: "18px",
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: "0 6px 18px rgba(162,107,232,0.12)",
            }}
          >
            💗 내 보관함
          </button>

          <div
            style={{
              marginTop: "18px",
              paddingTop: "20px",
              borderTop: "1px dashed #ffd1e0",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <button
              onClick={onShareAppClick}
              style={{
                width: "100%",
                padding: "16px",
                borderRadius: "18px",
                border: "2px solid #ffc1b8",
                backgroundColor: "#fff7f5",
                color: "#ff6f61",
                fontSize: "18px",
                fontWeight: 800,
                cursor: "pointer",
                boxShadow: "0 6px 18px rgba(255,111,97,0.12)",
              }}
            >
              친구 초대하기
            </button>
              {inviteGuest && <p style={{fontSize:13,color:"#795664",lineHeight:1.6}}>로그인 후 친구를 초대하면 새 친구의 첫 GIF 또는 AI 영상 완성 시 2크레딧을 받을 수 있어요.</p>}
              {inviteMessage && <p role="status">{inviteMessage}</p>}

            <button
              hidden={Capacitor.isNativePlatform()}
              onClick={handleInstallApp}
              style={{
                width: "100%",
                padding: "16px",
                borderRadius: "18px",
                border: "2px solid #ffd1e0",
                backgroundColor: "#fff8fb",
                color: "#ff4f87",
                fontSize: "18px",
                fontWeight: 800,
                cursor: "pointer",
                boxShadow: "0 6px 18px rgba(255,79,135,0.10)",
              }}
            >
              📱 홈화면에 설치하기
            </button>
            {showInstallGuide && <InstallGuide onClose={() => setShowInstallGuide(false)} />}
            {!Capacitor.isNativePlatform() && <button type="button" onClick={onFullscreenClick} style={{width:"100%",padding:14,borderRadius:16,border:"1px solid #e5d2f1",background:"#f7f0fc",color:"#7549ae",fontWeight:800,cursor:"pointer"}}>{fullscreen && fullscreenAvailable ? "전체화면 닫기" : "전체화면으로 보기"}</button>}
            {fullscreenNotice && <p role="status" style={{fontSize:13,color:"#795664",lineHeight:1.6}}>{fullscreenNotice}</p>}
          </div>
        </div>

        <p
          style={{
            marginTop: "20px",
            marginBottom: 0,
            fontSize: "13px",
            lineHeight: 1.6,
            color: "#999",
          }}
        >
          사진을 깨끗한 배경에서 찍으면
          <br />더 멋진 내짤을 만들 수 있습니다.
        </p>

        {/* 밤나무랩 앱 소개 */}
        <div
          style={{
            marginTop: "24px",
            padding: "14px",
            borderRadius: "16px",
            background: "#fff8fb",
            border: "1px solid #f5d9e3",
            textAlign: "center",
          }}
        >
          <img
            src="/bamnamulab-logo.png"
            alt="밤나무랩"
            style={{
              width: "56px",
              height: "56px",
              objectFit: "contain",
              marginBottom: "8px",
            }}
          />

          <div
            style={{
              fontWeight: 700,
              fontSize: "13px",
              color: "#555",
              marginBottom: "10px",
            }}
          >
            밤나무랩이 만든 앱
          </div>

          <a
            href="https://mea-luna.com"
            target="_blank"
            rel="noopener noreferrer"
            style={{display:"block",textDecoration:"none",padding:"10px",borderRadius:"12px",background:"#fff",border:"1px solid #e4d9ef",color:"inherit",marginBottom:"12px"}}
          >
            <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8,color:"#7653a1",fontWeight:700,fontSize:20,lineHeight:"28px",marginBottom:6}}>
              <img src="/mea-luna-icon.webp" alt="" width={28} height={28} loading="lazy" style={{display:"block",flexShrink:0,objectFit:"contain",borderRadius:7}} />
              <span>나의 달</span>
            </div>
            <div style={{fontSize:12,color:"#7653a1",marginBottom:8}}>Mea Luna</div>
            <div style={{fontSize:12,color:"#777",lineHeight:1.6}}>내가 태어난 순간의 달은 어떤 모습이었을까요?<br />수호 달, 성격 이야기, MBTI 비교, 오늘의 운세를<br />무료로 재미있게 볼 수 있어요.</div>
            <div style={{marginTop:10,padding:"9px 12px",borderRadius:10,background:"#7653a1",color:"#fff",fontWeight:700,fontSize:13}}>나의 달 보러가기</div>
          </a>
          <a
            href="https://momisflower.com"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "block",
              textDecoration: "none",
              padding: "10px",
              borderRadius: "12px",
              background: "#fff",
              border: "1px solid #f3d7e2",
              color: "inherit",
            }}
          >
            <div
              style={{
                color: "#ff4f87",
                fontWeight: 700,
                fontSize: "20px",
                lineHeight: "28px",
                marginBottom: "6px",
              }}
            >
              🌸 엄마는꽃
            </div>
            <div style={{fontSize:12,color:"#a05a78",marginBottom:8}}>Mom-is-Flower</div>

            <div
              style={{
                fontSize: "12px",
                color: "#777",
                lineHeight: 1.6,
              }}
            >
              꽃을 좋아하는 엄마에게
              <br />
              꽃 이름을 선물하세요.
              <br />
              AI가 꽃 이름과 꽃의 이야기를 찾아주는 앱
            </div>
            <div style={{marginTop:10,padding:"9px 12px",borderRadius:10,background:"#ff4f87",color:"#fff",fontWeight:700,fontSize:13}}>엄마는꽃 보러가기</div>
          </a>
          <a
            href="https://chantkpop.com/ko/?open=sign&intro=1"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="나만의 응원판 만들기 — ChantKPop 한국어 My Sign (새 탭)"
            style={{display:"block",textDecoration:"none",marginTop:12,padding:10,borderRadius:12,background:"#fff",border:"1px solid #e4d9ef",color:"inherit"}}
          >
            <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:8,marginBottom:12}}>
              <svg width="46" height="48" viewBox="0 0 56 58" aria-hidden="true" focusable="false" style={{flexShrink:0,overflow:"visible"}}>
                <g transform="rotate(-12 28 28)">
                  <path d="M25 33h6v21a3 3 0 0 1-6 0Z" fill="#f5eafa" stroke="#7653a1" strokeWidth="1.8" />
                  <rect x="5" y="9" width="46" height="29" rx="6" fill="#fff5dc" stroke="#7653a1" strokeWidth="2" />
                  <text x="28" y="27" textAnchor="middle" fontFamily="sans-serif" fontSize="12" fontWeight="700" fill="#7653a1">K-POP</text>
                  <path d="M39 30c-3-4-7 0 0 5 7-5 3-9 0-5Z" fill="#ff4f87" />
                </g>
                <path d="M6 4 3 1M17 3l-1-5M42 5l3-4" fill="none" stroke="#ff79a6" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <div style={{textAlign:"left"}}>
                <div style={{color:"#7653a1",fontWeight:700,fontSize:20,lineHeight:"28px"}}>ChantKPop</div>
                <div style={{fontSize:12,color:"#7653a1",lineHeight:1.6}}>K-pop으로 만나는 한글</div>
              </div>
            </div>
            <div style={{width:"88%",maxWidth:320,margin:"0 auto 12px",padding:3,boxSizing:"border-box",border:"2px solid #666",borderRadius:22,background:"#17151b",boxShadow:"0 1px 3px rgba(0,0,0,0.18)",overflow:"hidden"}}>
              <img src="/chantkpop-my-sign.webp" alt="스마트폰에 분홍색 손글씨로 쓴 지민과 하트 응원판" width={2048} height={945} loading="lazy" decoding="async" style={{display:"block",width:"100%",height:"auto",borderRadius:16}} />
            </div>
            <div style={{fontSize:12,color:"#777",lineHeight:1.6}}>K-pop을 사랑하는 전 세계 팬을 위한 앱.<br />한글을 쉽고 재미있게 배우고,<br />손글씨로 나만의 응원판을 만들어 보세요.</div>
            <div style={{marginTop:10,padding:"9px 12px",borderRadius:10,background:"#7653a1",color:"#fff",fontWeight:700,fontSize:13}}>나만의 응원판 만들기</div>
            <div style={{marginTop:6,fontSize:11,color:"#8c7a94"}}>chantkpop.com</div>
          </a>
        </div>

        {footer}

        <div
          className="nz-home-copyright"
          style={{
            marginTop: "24px",
            textAlign: "center",
            color: "#b8a5ac",
            fontSize: "11px",
            lineHeight: 1.8,
            fontWeight: 600,
            letterSpacing: "0.2px",
          }}
        >
          <div>친구들과의 추억을 움직이는 짤로 ✿</div>
          <div>© 2026 내짤4짤 · ver 1.2.1</div>
        </div>
      </div>
    </div>
  );
}

export default StartScreen;
