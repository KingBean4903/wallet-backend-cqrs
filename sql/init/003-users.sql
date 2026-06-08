INSERT INTO "Account" (
  id, 
  email,
  phone,
  type,
  status,
  "createdAt",
  "updatedAt"
)
VALUES (
  gen_random_uuid(),
  'subscriber@test.com',
  '254700000001',
  'user_wallet',
  'active',
  NOW(),
  NOW()
)
ON CONFLICT (email)
DO NOTHING;

INSERT INTO "Account" (
  id, 
  email,
  phone,
  type,
  status,
  "createdAt",
  "updatedAt"
)
VALUES (
  gen_random_uuid(),
  'userwallet@test.com',
  '254700000002',
  'user_wallet',
  'active',
  NOW(),
  NOW()
)
ON CONFLICT (email)
DO NOTHING;

INSERT INTO "Account" (
  id, 
  email,
  phone,
  type,
  status,
  "createdAt",
  "updatedAt"
)
VALUES (
  gen_random_uuid(),
  'merchant@test.com',
  '254700000004',
  'merchant',
  'active',
  NOW(),
  NOW()
)
ON CONFLICT (email)
DO NOTHING;
