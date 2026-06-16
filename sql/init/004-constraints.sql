ALTER TABLE "Transaction"
ADD CONSTRAINT chk_amount_positive CHECK (amount > 0);

ALTER TABLE "LedgerEntry" 
  ADD CONSTRAINT chk_debit_positive CHECK (debit >= 0),
  ADD CONSTRAINT chk_credit_positive CHECK (credit >= 0),
  ADD CONSTRAINT check_single_side   CHECK (
      (debit > 0 AND credit = 0) OR
      (debit = 0 AND credit > 0)
  );
