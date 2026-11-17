-- Older Docker volumes used the numeric session ID as both the key and display ID.
-- PostgreSQL preserves existing foreign keys when these columns are renamed.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'attendance_sessions'
          AND column_name = 'session_serial_id'
    ) THEN
        ALTER TABLE attendance_sessions RENAME COLUMN session_id TO session_serial_id;
        ALTER TABLE attendance_records RENAME COLUMN session_id TO session_serial_id;
        ALTER TABLE attendance_sessions ADD COLUMN session_id varchar(50);
        UPDATE attendance_sessions SET session_id = session_serial_id::text;
        ALTER TABLE attendance_sessions ALTER COLUMN session_id SET NOT NULL;
        ALTER TABLE attendance_sessions ADD UNIQUE (session_id);
    END IF;
END $$;

-- Keep existing records and assign stable references where the old schema had none.
ALTER TABLE attendance_records ADD COLUMN IF NOT EXISTS reference_code varchar(50);
UPDATE attendance_records SET reference_code = 'legacy-' || record_id WHERE reference_code IS NULL;
ALTER TABLE attendance_records ALTER COLUMN reference_code SET NOT NULL;

-- Older volumes can contain repeated historical check-ins. Enforce uniqueness for new rows.
CREATE UNIQUE INDEX IF NOT EXISTS unique_new_student_session
    ON attendance_records (session_serial_id, student_id)
    WHERE reference_code NOT LIKE 'legacy-%';

-- Extend existing sessions without rewriting their course or timestamp data.
ALTER TABLE attendance_sessions
    ADD COLUMN IF NOT EXISTS section_number varchar(20),
    ADD COLUMN IF NOT EXISTS session_date date,
    ADD COLUMN IF NOT EXISTS duration_minutes integer,
    ADD COLUMN IF NOT EXISTS owner_token_hash text,
    ADD COLUMN IF NOT EXISTS closed_at timestamptz,
    ADD COLUMN IF NOT EXISTS qr_token_hash text,
    ADD COLUMN IF NOT EXISTS qr_expires_at timestamptz;

-- Six-character receipts are reserved for the verified attendance flow.
CREATE UNIQUE INDEX IF NOT EXISTS unique_attendance_receipt
    ON attendance_records (reference_code)
    WHERE reference_code ~ '^[A-Z0-9]{6}$';
