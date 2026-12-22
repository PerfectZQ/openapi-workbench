import { useLayoutEffect, useRef, useState, type AriaAttributes, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, X } from 'lucide-react'
import { Select } from './Select'
import { tagSeparator, tagValues } from './tag-values'
import './tag-input.css'

export function ValueTag({ label, invalid, disabled, onRemove }: {
  label: string
  invalid?: boolean
  disabled?: boolean
  onRemove: (button: HTMLButtonElement) => void
}) {
  const { t } = useTranslation()
  const remove = t('tagInput.remove', { label })
  return <li className="value-tag" data-invalid={invalid || undefined}>
    <span title={label}>{label}</span>
    <button type="button" disabled={disabled} title={remove} aria-label={remove}
      onClick={event => onRemove(event.currentTarget)}><X size={13} aria-hidden="true" /></button>
  </li>
}

export interface TagInputProps extends Pick<AriaAttributes, 'aria-invalid' | 'aria-describedby'> {
  id?: string
  label: string
  value: readonly string[]
  onChange: (next: string[]) => void
  placeholder?: string
  separator?: RegExp
  options?: readonly { value: string; label: string }[]
  isInvalid?: (item: string) => boolean
  children?: ReactNode
}

export function TagInput({ label, value, onChange, placeholder, separator = tagSeparator, options, isInvalid, children, ...inputProps }: TagInputProps) {
  const { t } = useTranslation()
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  // 保留正在编辑的末项，预览和提交都能读取尚未按回车的值。
  const [editing, setEditing] = useState(false)
  const text = editing ? value.at(-1) ?? '' : ''
  const selected = tagValues(editing ? value.slice(0, -1) : value)
  const labels = new Map(options?.map(option => [option.value, option.label]))
  const selectedSet = new Set(selected)
  const candidates = [...labels].filter(([code]) => !selectedSet.has(code))

  useLayoutEffect(() => {
    const items = list.current
    if (items?.parentElement?.contains(document.activeElement)) items.scrollTop = items.scrollHeight
  }, [selected.length])

  function commit(items: string[]) {
    setEditing(false)
    onChange(tagValues([...selected, ...items]))
  }

  function edit(next: string, composing: boolean) {
    const parts = next.split(separator)
    if (!composing && parts.length > 1) return commit(parts)
    setEditing(next !== '')
    onChange(next ? [...selected, next] : selected)
  }

  const action = text ? t('tagInput.add', { label: text }) : t('tagInput.clear')
  return <div className="tag-input" onBlur={event => {
    if (!editing || event.currentTarget.contains(event.relatedTarget)) return
    // 按钮按下和抬起之间不换行，避免移动提交目标。
    if (!(event.relatedTarget instanceof HTMLButtonElement)) commit([text])
  }}>
    <ul ref={list} aria-label={t('tagInput.selected')} onClick={event => {
      if (event.target === event.currentTarget) input.current?.focus()
    }}>
      {selected.map(item => <ValueTag key={item} label={labels.get(item) || item} invalid={isInvalid?.(item)} onRemove={() => {
        const remaining = selected.filter(other => other !== item)
        onChange(text ? [...remaining, text] : remaining)
        input.current?.focus()
      }} />)}
      <li role="none" className="tag-input-entry">
        <input {...inputProps} ref={input} aria-label={label} autoComplete="off" value={text}
          placeholder={selected.length ? t('tagInput.more') : placeholder ?? t('tagInput.placeholder')}
          onChange={event => edit(event.target.value, (event.nativeEvent as InputEvent).isComposing)}
          onCompositionEnd={event => edit(event.currentTarget.value, false)}
          onPaste={event => {
            const values = event.clipboardData.getData('text/plain').split(separator)
            if (values.length < 2) return
            event.preventDefault()
            const { selectionStart, selectionEnd } = event.currentTarget
            const rest = text.slice(0, selectionStart ?? 0) + text.slice(selectionEnd ?? text.length)
            commit([rest, ...values])
          }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return
            if (event.key === 'Enter' && text) {
              event.preventDefault()
              commit([text])
            } else if (event.key === 'Backspace' && !text && selected.length && !event.repeat) {
              event.preventDefault()
              onChange(selected.slice(0, -1))
            }
          }} />
      </li>
    </ul>
    {(text || selected.length > 0) && <button className="tag-input-action" type="button" title={action} aria-label={action}
      onClick={() => {
        if (text) commit([text])
        else onChange([])
        input.current?.focus()
      }}>{text ? <Plus size={16} aria-hidden="true" /> : <X size={15} aria-hidden="true" />}</button>}
    {children}
    {!!candidates.length && <Select className="tag-input-options" aria-label={t('tagInput.choose', { label })}
      onValueChange={item => {
        commit([text, item])
        if (candidates.length === 1) input.current?.focus()
      }}>
      {candidates.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
    </Select>}
  </div>
}
