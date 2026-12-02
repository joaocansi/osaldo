'use client';

import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { CardBrand, CreateLocalCardInput } from '@/lib/types';

interface CardModalProps {
  onSubmit: (input: CreateLocalCardInput) => Promise<void>;
  onClose: () => void;
}

export function CardModal({ onSubmit, onClose }: CardModalProps) {
  const [name, setName] = useState('');
  const [institutionName, setInstitutionName] = useState('Cartão Local');
  const [brand, setBrand] = useState<CardBrand>('MASTERCARD');
  const [lastFourDigits, setLastFourDigits] = useState('');
  const [creditLimitRaw, setCreditLimitRaw] = useState('3000');
  const [closingDay, setClosingDay] = useState('20');
  const [dueDay, setDueDay] = useState('5');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const creditLimit = Number(creditLimitRaw.replace(',', '.'));
    if (!Number.isFinite(creditLimit) || creditLimit < 0) {
      setError('Informe um limite de crédito válido.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        institutionName: institutionName.trim() || 'Cartão Local',
        brand,
        lastFourDigits: lastFourDigits.replace(/\D/g, '').slice(-4) || undefined,
        creditLimit,
        closingDay: closingDay ? Number(closingDay) : undefined,
        dueDay: dueDay ? Number(dueDay) : undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar cartão local.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Novo cartão local">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Novo cartão local</h2>
            <p className="card-subtitle">
              Cartões locais permitem lançar compras manualmente e acompanhar o uso do limite.
            </p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar modal">
            <X size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="field">
            <label htmlFor="card-name">Nome do cartão</label>
            <input
              id="card-name"
              className="input"
              type="text"
              placeholder="Ex.: Cartão da Família, Mastercard Pessoal"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="card-inst">Emissor / Banco</label>
              <input
                id="card-inst"
                className="input"
                type="text"
                placeholder="Ex.: Controle Manual"
                value={institutionName}
                onChange={(e) => setInstitutionName(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="card-brand">Bandeira</label>
              <select
                id="card-brand"
                className="select"
                value={brand}
                onChange={(e) => setBrand(e.target.value as CardBrand)}
              >
                <option value="MASTERCARD">Mastercard</option>
                <option value="VISA">Visa</option>
                <option value="ELO">Elo</option>
                <option value="AMEX">American Express</option>
                <option value="HIPERCARD">Hipercard</option>
                <option value="OTHER">Outra</option>
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="card-limit">Limite total (R$)</label>
              <input
                id="card-limit"
                className="input tabular"
                type="text"
                inputMode="decimal"
                value={creditLimitRaw}
                onChange={(e) => setCreditLimitRaw(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="card-digits">Últimos 4 dígitos (opcional)</label>
              <input
                id="card-digits"
                className="input tabular"
                type="text"
                maxLength={4}
                placeholder="1234"
                value={lastFourDigits}
                onChange={(e) => setLastFourDigits(e.target.value.replace(/\D/g, '').slice(0, 4))}
              />
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="card-close">Dia de fechamento</label>
              <input
                id="card-close"
                className="input tabular"
                type="number"
                min={1}
                max={31}
                value={closingDay}
                onChange={(e) => setClosingDay(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="card-due">Dia de vencimento</label>
              <input
                id="card-due"
                className="input tabular"
                type="number"
                min={1}
                max={31}
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
              />
            </div>
          </div>

          {error && <div className="notice notice-error">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Criando...' : 'Criar cartão local'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
