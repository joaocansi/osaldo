'use client';

import { useState, type FormEvent } from 'react';
import { Lock, X } from 'lucide-react';
import type {
  Account,
  CreateLocalTransactionInput,
  CreditCard,
  TransactionDirection,
  TransactionTargetType,
} from '@/lib/types';
import { COMMON_CATEGORIES, formatCurrency } from '@/lib/format';

interface TransactionModalProps {
  accounts: Account[];
  cards: CreditCard[];
  initialTargetType?: TransactionTargetType;
  initialTargetId?: string;
  onSubmit: (input: CreateLocalTransactionInput) => Promise<void>;
  onClose: () => void;
}

export function TransactionModal({
  accounts,
  cards,
  initialTargetType,
  initialTargetId,
  onSubmit,
  onClose,
}: TransactionModalProps) {
  // Regra de negócio: somente contas e cartões LOCAIS aceitam lançamentos manuais
  const localAccounts = accounts.filter((a) => a.canAddManualTransactions);
  const localCards = cards.filter((c) => c.canAddManualTransactions);
  const providerResourcesCount =
    accounts.filter((a) => !a.canAddManualTransactions).length +
    cards.filter((c) => !c.canAddManualTransactions).length;

  const defaultTargetType: TransactionTargetType =
    initialTargetType ?? (localAccounts.length > 0 ? 'ACCOUNT' : 'CARD');

  const [targetType, setTargetType] = useState<TransactionTargetType>(defaultTargetType);
  const [targetId, setTargetId] = useState<string>(() => {
    if (initialTargetId) return initialTargetId;
    if (defaultTargetType === 'ACCOUNT') return localAccounts[0]?.id ?? '';
    return localCards[0]?.id ?? '';
  });
  const [direction, setDirection] = useState<TransactionDirection>('EXPENSE');
  const [description, setDescription] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState(COMMON_CATEGORIES[0]);
  const [paymentMethod, setPaymentMethod] = useState('PIX');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availableTargets = targetType === 'ACCOUNT' ? localAccounts : localCards;
  const hasAnyLocalTarget = localAccounts.length > 0 || localCards.length > 0;

  function handleChangeTargetType(next: TransactionTargetType) {
    setTargetType(next);
    const list = next === 'ACCOUNT' ? localAccounts : localCards;
    setTargetId(list[0]?.id ?? '');
    if (next === 'CARD') {
      setDirection('EXPENSE');
      setPaymentMethod('Crédito à vista');
    } else {
      setPaymentMethod('PIX');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedAmount = Number(amountRaw.replace(',', '.'));
    if (!targetId) {
      setError('Selecione uma conta ou cartão local para continuar.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Informe um valor válido maior que zero.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        targetType,
        targetId,
        date,
        description: description.trim(),
        amount: parsedAmount,
        direction,
        category,
        paymentMethod: paymentMethod.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar a transação.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Nova transação local">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Nova transação local</h2>
            <p className="card-subtitle">
              Registre receitas ou despesas em suas contas e cartões locais.
            </p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar modal">
            <X size={22} />
          </button>
        </div>

        {providerResourcesCount > 0 && (
          <div className="notice notice-info">
            <Lock size={20} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              Contas e cartões sincronizados via provedores externos (como o Meu Pluggy) são
              atualizados automaticamente e não aceitam lançamentos manuais.
            </div>
          </div>
        )}

        {!hasAnyLocalTarget ? (
          <div className="notice notice-warning">
            <div>
              Você ainda não possui nenhuma conta local nem cartão local cadastrado. Crie primeiro
              uma conta ou cartão local para adicionar transações manualmente.
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="grid-2">
              <div className="field">
                <label>Onde lançar</label>
                <div className="segmented" role="group" aria-label="Tipo de destino">
                  <button
                    type="button"
                    className={targetType === 'ACCOUNT' ? 'active' : ''}
                    onClick={() => handleChangeTargetType('ACCOUNT')}
                    disabled={localAccounts.length === 0}
                  >
                    Conta Local
                  </button>
                  <button
                    type="button"
                    className={targetType === 'CARD' ? 'active' : ''}
                    onClick={() => handleChangeTargetType('CARD')}
                    disabled={localCards.length === 0}
                  >
                    Cartão Local
                  </button>
                </div>
              </div>

              <div className="field">
                <label>Tipo de movimentação</label>
                <div className="segmented" role="group" aria-label="Direção da transação">
                  <button
                    type="button"
                    className={direction === 'EXPENSE' ? 'active' : ''}
                    onClick={() => setDirection('EXPENSE')}
                  >
                    Saída / Gasto
                  </button>
                  <button
                    type="button"
                    className={direction === 'INCOME' ? 'active' : ''}
                    onClick={() => setDirection('INCOME')}
                  >
                    Entrada / Estorno
                  </button>
                </div>
              </div>
            </div>

            <div className="field">
              <label htmlFor="tx-target">
                {targetType === 'ACCOUNT' ? 'Conta local' : 'Cartão de crédito local'}
              </label>
              <select
                id="tx-target"
                className="select"
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                required
              >
                {availableTargets.length === 0 ? (
                  <option value="">Nenhum item local disponível</option>
                ) : (
                  availableTargets.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.institutionName}) —{' '}
                      {'balance' in item
                        ? formatCurrency(item.balance)
                        : `Disponível: ${formatCurrency(item.availableLimit)}`}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="field">
              <label htmlFor="tx-description">Descrição</label>
              <input
                id="tx-description"
                className="input"
                type="text"
                placeholder="Ex.: Supermercado, Farmácia, Salário..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="tx-amount">Valor (R$)</label>
                <input
                  id="tx-amount"
                  className="input tabular"
                  type="text"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={amountRaw}
                  onChange={(e) => setAmountRaw(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="tx-date">Data</label>
                <input
                  id="tx-date"
                  className="input"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label htmlFor="tx-category">Categoria</label>
                <select
                  id="tx-category"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {COMMON_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="tx-method">Forma de pagamento</label>
                <input
                  id="tx-method"
                  className="input"
                  type="text"
                  placeholder="Ex.: PIX, Dinheiro, Crédito à vista"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="tx-notes">Observações (opcional)</label>
              <textarea
                id="tx-notes"
                className="textarea"
                placeholder="Algum detalhe adicional que ajude a lembrar desse lançamento"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {error && <div className="notice notice-error">{error}</div>}

            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Salvando...' : 'Salvar transação'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
