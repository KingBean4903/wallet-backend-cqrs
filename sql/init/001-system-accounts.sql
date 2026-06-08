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
  'settlement@system.internal',
  'SYSTEM_SETTLEMENT',
  'settlement',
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
  'mpesa@system.internal',
  'SYSTEM_MPESA',
  'external',
  'active',
  NOW(),
  NOW()
)
ON CONFLICT (email)
DO NOTHING;




