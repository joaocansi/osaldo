'use client';

import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { AccountKind, CreateLocalAccountInput } from '@/lib/types';

interface AccountModalProps {
  onSubmit: (input: CreateLocalAccountInput) => Promise<void>;
  onClose: () => void;
}

export function AccountModal({ onSubmit, onClose }: AccountModalProps) {
  const [name, setName] = useState('');
  const [institutionName, setInstitutionName] = useState('Controle Pessoal');
  const [kind, setKind] = useState<AccountKind>('CHECKING');
  const [balanceRaw, setBalanceRaw] = useState('0');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const initialBalance = Number(balanceRaw.replace(',', '.'));
    if (!Number.isFinite(initialBalance)) {
      setError('Informe um saldo inicial numérico válido.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        institutionName: institutionName.trim() || 'Controle Pessoal',
        kind,
        initialBalance,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar conta local.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Nova conta local">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Nova conta local</h2>
            <p className="card-subtitle">
              Ideal para dinheiro em espécie, cofres ou contas que você prefere controlar manualmente.
            </p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar modal">
            <X size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="field">
            <label htmlFor="acc-name">Nome da conta</label>
            <input
              id="acc-name"
              className="input"
              type="text"
              placeholder="Ex.: Carteira, Reserva da Casa, Conta Corrente"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="acc-inst">Instituição ou origem</label>
            <input
              id="acc-inst"
              className="input"
              type="text"
              placeholder="Ex.: Controle Pessoal, Banco X"
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="acc-kind">Tipo de conta</label>
              <select
                id="acc-kind"
                className="select"
                value={kind}
                onChange={(e) => setKind(e.target.value as AccountKind)}
              >
                <option value="CHECKING">Conta Corrente</option>
                <option value="SAVINGS">Poupança / Reserva</option>
                <option value="CASH">Carteira / Dinheiro</option>
                <option value="INVESTMENT">Investimentos</option>
                <option value="OTHER">Outra Conta</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="acc-balance">Saldo inicial (R$)</label>
              <input
                id="acc-balance"
                className="input tabular"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={balanceRaw}
                onChange={(e) => setBalanceRaw(e.target.value)}
                required
              />
            </div>
          </div>

          {error && <div className="notice notice-error">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Criando...' : 'Criar conta local'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
