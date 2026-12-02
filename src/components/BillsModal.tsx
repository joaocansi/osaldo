'use client';

import { useEffect, useState } from 'react';
import { ReceiptText, X } from 'lucide-react';
import type { CreditCard, CreditCardBill } from '@/lib/types';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';

interface BillsModalProps {
  card: CreditCard;
  onClose: () => void;
}

export function BillsModal({ card, onClose }: BillsModalProps) {
  const [bills, setBills] = useState<CreditCardBill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getCardBills(card.id)
      .then((res) => {
        if (active) setBills(res.bills);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Erro ao carregar faturas.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [card.id]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Faturas do cartão">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Faturas — {card.name}</h2>
            <p className="card-subtitle">
              {card.institutionName}
              {card.lastFourDigits ? ` · Final ${card.lastFourDigits}` : ''}
            </p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar modal">
            <X size={22} />
          </button>
        </div>

        {loading && <p>Carregando faturas...</p>}
        {error && <div className="notice notice-error">{error}</div>}

        {!loading && !error && bills.length === 0 && (
          <div className="empty-state" style={{ padding: '24px 12px' }}>
            <div className="empty-icon">
              <ReceiptText size={28} />
            </div>
            <h3>Nenhuma fatura sincronizada</h3>
            <p>
              Quando o banco enviar faturas fechadas ou abertas via Open Finance, elas aparecerão
              listadas aqui.
            </p>
          </div>
        )}

        {!loading && bills.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {bills.map((bill) => (
              <div
                key={bill.id}
                className="card-beige"
                style={{
                  padding: 18,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--green-900)' }}>
                    Vencimento: {formatDate(bill.dueDate)}
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--gray-600)', marginTop: 4 }}>
                    Fechamento: {formatDate(bill.closingDate)}
                    {bill.minimumPaymentAmount != null && (
                      <span> · Mínimo: {formatCurrency(bill.minimumPaymentAmount)}</span>
                    )}
                  </div>
                </div>
                <div className="tabular" style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                  {formatCurrency(bill.totalAmount, bill.currencyCode)}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
