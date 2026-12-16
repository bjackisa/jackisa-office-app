'use client'

import { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'

export function ContactForm() {
  const [sent, setSent] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', company: '', message: '' })

  return (
    <form
      className="glass-panel-light rounded-3xl p-6 sm:p-8"
      onSubmit={(event) => {
        event.preventDefault()
        const subject = encodeURIComponent(`Jackisa Office enquiry — ${form.company || form.name}`)
        const body = encodeURIComponent(`Name: ${form.name}\nEmail: ${form.email}\nCompany: ${form.company}\n\n${form.message}`)
        window.location.href = `mailto:hello@jackisa.com?subject=${subject}&body=${body}`
        setSent(true)
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { key: 'name', label: 'Your name', placeholder: 'Joseph Abdi', type: 'text' },
          { key: 'email', label: 'Work email', placeholder: 'joseph@company.com', type: 'email' },
          { key: 'company', label: 'Company', placeholder: 'Company name', type: 'text' },
        ].map((field) => (
          <label key={field.key} className={field.key === 'company' ? 'sm:col-span-2' : ''}>
            <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{field.label}</span>
            <input
              required={field.key !== 'company'}
              type={field.type}
              value={form[field.key as keyof typeof form]}
              onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))}
              placeholder={field.placeholder}
              className="mt-2 h-11 w-full rounded-xl border border-line bg-surface px-3 text-[12px] outline-none transition-colors placeholder:text-faint focus:border-primary/40"
            />
          </label>
        ))}
        <label className="sm:col-span-2">
          <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">What do you want to solve?</span>
          <textarea
            required
            value={form.message}
            onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))}
            placeholder="Tell us about the business, the team and the workflow that hurts."
            rows={5}
            className="mt-2 w-full resize-none rounded-xl border border-line bg-surface p-3 text-[12px] outline-none transition-colors placeholder:text-faint focus:border-primary/40"
          />
        </label>
      </div>
      <button type="submit" className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#070b14] text-[11px] font-semibold text-white transition-colors hover:bg-[#111827]">
        {sent ? 'Opening your email app…' : 'Send enquiry'} <ArrowUpRight className="h-3.5 w-3.5" />
      </button>
      <p className="mt-3 text-center text-[10px] text-muted-foreground">This opens your email app with the message ready to send.</p>
    </form>
  )
}
