import { BigButton } from './ui'

export function Confirm({ message, okLabel, onOk, onCancel, danger }: { message: string; okLabel: string; onOk: () => void; onCancel: () => void; danger?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 px-6" onClick={onCancel}>
      <div className="anim-pop w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-center text-lg font-bold text-slate-800">{message}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <BigButton color="bg-slate-400" onClick={onCancel}>
            취소
          </BigButton>
          <BigButton color={danger ? 'bg-rose-500' : 'bg-orange-500'} onClick={onOk}>
            {okLabel}
          </BigButton>
        </div>
      </div>
    </div>
  )
}
