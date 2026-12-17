'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { ErrorBoundary } from '@/components/errors/ErrorBoundary'
import { wrapModalTab } from './modal-keyboard'

const ContactExperience = dynamic(
  () => import('@/components/contact/ContactExperience').then(module => module.ContactExperience),
  { ssr: false, loading: () => <ContactFallback /> },
)

export function warmContact() {
  void import('@/components/contact/ContactExperience').catch(() => undefined)
}

function ContactFallback({ failed = false }: { failed?: boolean }) {
  return <div className="studio-contact-loading" role="status">
    <h2>{failed ? 'The conversation sheet couldn’t load.' : 'A good place to start.'}</h2>
    <p>{failed ? 'You can still reach me on the contact page.' : 'Opening a conversation…'}</p>
    {/* A real navigation path also works when a required JS file failed. */}
    <a href="/contact">Open the contact page</a>
  </div>
}

/** Native modal semantics keep background controls inert and return focus. */
export function StudioContactDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const onClosed = useRef(onClose)
  const [closing, setClosing] = useState(false)
  onClosed.current = onClose

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    const previous = document.activeElement
    const key = (event: KeyboardEvent) => wrapModalTab(event, node)
    node.addEventListener('keydown', key)
    node.showModal()
    return () => {
      node.removeEventListener('keydown', key)
      node.close()
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])

  const close = useCallback(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) onClosed.current()
    else setClosing(true)
  }, [])

  useEffect(() => {
    if (!closing) return
    const timer = window.setTimeout(() => onClosed.current(), 180)
    return () => window.clearTimeout(timer)
  }, [closing])

  return <dialog ref={dialog} className="studio-contact-dialog" data-closing={closing}
    aria-label="Start a conversation" onCancel={event => { event.preventDefault(); close() }}>
    <button className="studio-contact-dismiss" onClick={close} aria-label="Close conversation"><X size={18} /></button>
    <ErrorBoundary fallback={<ContactFallback failed />}>
      <ContactExperience context="dialog" headingId="studio-contact-title" />
    </ErrorBoundary>
  </dialog>
}
