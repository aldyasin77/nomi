-- Migration: Budget-Linked Transfer (Izinkan category_id pada transaksi transfer)
-- Memungkinkan transaksi tipe 'transfer' memiliki category_id untuk kebutuhan alokasi budget/target tabungan.

-- 1. Pastikan tidak ada constraint yang melarang category_id untuk transfer
DO $$
BEGIN
    -- Menghapus constraint lama jika ada yang membatasi category_id hanya untuk expense/income
    IF EXISTS (
        SELECT 1 FROM information_schema.constraint_column_usage 
        WHERE table_schema = 'public' 
          AND table_name = 'transactions' 
          AND constraint_name = 'transactions_transfer_category_check'
    ) THEN
        ALTER TABLE public.transactions DROP CONSTRAINT transactions_transfer_category_check;
    END IF;
END $$;

-- 2. Pastikan foreign key category_id mengizinkan NULL (opsional) dan ON DELETE SET NULL
-- (Schema dasar sudah memakai UUID REFERENCES public.categories(id) ON DELETE SET NULL)

-- 3. Update fungsi process_due_transactions agar recurring transfer juga mempertahankan category_id
CREATE OR REPLACE FUNCTION public.process_due_transactions(current_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_now TIMESTAMP WITH TIME ZONE;
    v_current_day INT;
    v_current_month_str TEXT;
    v_item RECORD;
    v_processed_count INT := 0;
    v_clean_type TEXT;
    v_tx_date DATE;
BEGIN
    v_now := NOW() AT TIME ZONE 'Asia/Jakarta';
    v_current_day := EXTRACT(DAY FROM v_now)::INT;
    v_current_month_str := TO_CHAR(v_now, 'YYYY-MM');
    v_tx_date := CURRENT_DATE;

    FOR v_item IN
        SELECT rt.*
        FROM public.recurring_transactions rt
        WHERE rt.user_id = current_user_id
          AND rt.day_of_month <= v_current_day
          AND (rt.last_processed_month IS NULL OR rt.last_processed_month <> v_current_month_str)
        ORDER BY rt.day_of_month ASC
    LOOP
        v_clean_type := LOWER(TRIM(v_item.type));
        IF v_clean_type = 'pengeluaran' THEN
            v_clean_type := 'expense';
        ELSIF v_clean_type = 'pemasukan' THEN
            v_clean_type := 'income';
        END IF;

        INSERT INTO public.transactions (
            user_id,
            wallet_id,
            to_wallet_id,
            category_id,
            type,
            amount,
            note,
            transaction_date
        ) VALUES (
            current_user_id,
            v_item.wallet_id,
            CASE WHEN v_clean_type = 'transfer' THEN v_item.to_wallet_id ELSE NULL END,
            v_item.category_id,
            v_clean_type,
            v_item.amount,
            COALESCE(v_item.note, 'Transaksi Rutin'),
            v_tx_date
        );

        UPDATE public.recurring_transactions
        SET last_processed_month = v_current_month_str,
            updated_at = NOW()
        WHERE id = v_item.id;

        v_processed_count := v_processed_count + 1;
    END LOOP;

    RETURN jsonb_build_object(
        'success', TRUE,
        'processed_count', v_processed_count,
        'month', v_current_month_str
    );
END;
$$;

