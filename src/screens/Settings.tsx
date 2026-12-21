import { useEffect, useState } from 'react'
import { useSave } from '../store/useSave'
import { Confirm } from '../components/Confirm'
import { isIos, isStandalone, useInstallPrompt } from '../pwa'
import { canSpeakJapanese, onVoicesChanged, speak } from '../audio/speech'

export default function Settings() {
  const settings = useSave((s) => s.settings)
  const update = useSave((s) => s.updateSettings)
  const resetAll = useSave((s) => s.resetAll)
  const [askReset, setAskReset] = useState(false)
  const [hasVoice, setHasVoice] = useState(canSpeakJapanese())
  useEffect(() => onVoicesChanged(() => setHasVoice(canSpeakJapanese())), [])

  return (
    <div className="px-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))]">
      <h1 className="text-2xl font-black text-slate-800">설정</h1>

      <Section title="발음">
        <Row label="읽기 속도">
          <Segmented
            value={settings.rate}
            options={[
              ['normal', '보통'],
              ['slow', '느리게'],
            ]}
            onChange={(v) => {
              update({ rate: v })
              speak('ありがとう', v)
            }}
          />
        </Row>
        <Row label="정답 발음 자동 재생">
          <Toggle on={settings.autoPlay} onChange={(v) => update({ autoPlay: v })} />
        </Row>
        <div className={`mt-2 rounded-xl p-3 text-sm ${hasVoice ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
          {hasVoice
            ? '✅ 일본어 음성을 사용할 수 있어요.'
            : '⚠️ 이 기기에서 일본어 음성을 찾지 못했어요. 듣기 문제는 나오지 않아요. 휴대폰 설정 → 텍스트 음성 변환(TTS)에서 일본어 음성을 설치해 보세요.'}
        </div>
      </Section>

      <Section title="게임">
        <Row label="효과음">
          <Toggle on={settings.sfx} onChange={(v) => update({ sfx: v })} />
        </Row>
        <Row label="자유 모드 (모든 스테이지 열기)">
          <Toggle on={settings.freeMode} onChange={(v) => update({ freeMode: v })} />
        </Row>
        <Row label="제한 시간">
          <Segmented
            value={String(settings.timerSec)}
            options={[
              ['5', '5초'],
              ['10', '10초'],
              ['15', '15초'],
              ['0', '없음'],
            ]}
            onChange={(v) => update({ timerSec: Number(v) })}
          />
        </Row>
      </Section>

      <InstallSection />

      <Section title="데이터">
        <p className="text-sm text-slate-500">진행 상황은 이 기기의 브라우저에 저장돼요. 브라우저 데이터를 지우면 기록도 사라져요.</p>
        <button
          type="button"
          onClick={() => setAskReset(true)}
          className="mt-3 min-h-12 w-full rounded-2xl bg-rose-100 font-bold text-rose-700 active:scale-95"
        >
          모든 기록 초기화
        </button>
      </Section>
      {askReset && (
        <Confirm
          danger
          message="정말 모든 기록을 지울까요? 되돌릴 수 없어요."
          okLabel="초기화"
          onOk={() => {
            resetAll()
            setAskReset(false)
          }}
          onCancel={() => setAskReset(false)}
        />
      )}
    </div>
  )
}

function InstallSection() {
  const { canInstall, install } = useInstallPrompt()
  const [done, setDone] = useState(false)
  if (isStandalone() || done) {
    return (
      <Section title="앱 설치">
        <p className="text-sm font-bold text-emerald-600">✅ 홈 화면 앱으로 실행 중이에요. 인터넷 없이도 플레이할 수 있어요.</p>
      </Section>
    )
  }
  return (
    <Section title="앱 설치">
      <p className="text-sm text-slate-500">홈 화면에 설치하면 앱처럼 전체 화면으로 열리고, 인터넷이 없어도 플레이할 수 있어요.</p>
      {canInstall ? (
        <button
          type="button"
          onClick={async () => setDone(await install())}
          className="mt-3 min-h-14 w-full rounded-2xl bg-orange-500 text-lg font-black text-white shadow active:scale-95"
        >
          📲 홈 화면에 설치
        </button>
      ) : isIos() ? (
        <ol className="mt-3 list-decimal space-y-1 rounded-2xl bg-orange-50 p-3 pl-8 text-sm text-slate-700">
          <li>Safari에서 이 페이지를 열어요</li>
          <li>아래쪽 <b>공유 버튼(□↑)</b>을 눌러요</li>
          <li><b>홈 화면에 추가</b>를 눌러요</li>
        </ol>
      ) : (
        <ol className="mt-3 list-decimal space-y-1 rounded-2xl bg-orange-50 p-3 pl-8 text-sm text-slate-700">
          <li>Chrome에서 이 페이지를 열어요</li>
          <li>오른쪽 위 <b>⋮ 메뉴</b>를 눌러요</li>
          <li><b>홈 화면에 추가</b> 또는 <b>앱 설치</b>를 눌러요</li>
        </ol>
      )}
    </Section>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5 rounded-3xl bg-white p-4 shadow-md">
      <h2 className="mb-2 text-sm font-bold text-slate-500">{title}</h2>
      {children}
    </section>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 border-b border-slate-100 last:border-0">
      <span className="font-semibold text-slate-700">{label}</span>
      {children}
    </div>
  )
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={`relative h-8 w-14 rounded-full transition ${on ? 'bg-emerald-500' : 'bg-slate-300'}`}>
      <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-7' : 'left-1'}`} />
    </button>
  )
}

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-xl bg-slate-100 p-1">
      {options.map(([v, label]) => (
        <button key={v} type="button" onClick={() => onChange(v)} className={`min-h-10 rounded-lg px-3 text-sm font-bold transition ${value === v ? 'bg-white text-orange-600 shadow' : 'text-slate-500'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}
