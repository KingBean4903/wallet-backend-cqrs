INSERT INTO "Wallet" (
  id, 
  "accountId",
  currency,
  status,
  "createdAt"
)
SELECT 
  gen_random_uuid(),
  id,
  'KES',
  'ACTIVE',
  NOW()
FROM "Account" a 
WHERE a.phone='SYSTEM_SETTLEMENT'
ON CONFLICT ("accountId")
DO NOTHING;

INSERT INTO "Wallet" (
  id, 
  "accountId",
  currency,
  status,
  "createdAt"
)
SELECT 
  gen_random_uuid(),
  id,
  'KES',
  'ACTIVE',
  NOW()
FROM "Account" b
WHERE b.phone='SYSTEM_MPESA'
ON CONFLICT ("accountId")
DO NOTHING;

INSERT INTO "Wallet" (
  id, 
  "accountId",
  currency,
  status,
  "createdAt"
)
SELECT 
  gen_random_uuid(),
  id,
  'KES',
  'ACTIVE',
  NOW()
FROM "Account"
WHERE phone='254700000001';


INSERT INTO "Wallet" (
  id, 
  "accountId",
  currency,
  status,
  "createdAt"
)
SELECT 
  gen_random_uuid(),
  id,
  'KES',
  'ACTIVE',
  NOW()
FROM "Account"
WHERE phone='254700000002';

INSERT INTO "Wallet" (
  id, 
  "accountId",
  currency,
  status,
  "createdAt"
)
SELECT 
  gen_random_uuid(),
  id,
  'KES',
  'ACTIVE',
  NOW()
FROM "Account"
WHERE phone='254700000004';
