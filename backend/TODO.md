# Backend Chat App - Fixes Complete ✅

## 1. JWT Secret Config
**Created:** .env.example
**Action:** Copy to .env, set:
```
JWT_SECRET=$(openssl rand -base64 32)
MONGO_URL=mongodb://localhost:27017/nest_chat
```
**Private:** .env → .gitignore

## 2. Login Flow - Fixed Bugs
**Changes:**
- `src/auth/auth.controller.ts`: login() now uses `@Req() req.user` (passport sets req.user after validate)
- `src/users/user.schema.ts`: Created correct schema
- `src/users/users.service.ts`: Fixed create() param, imports, formatting
- Updated users.module.ts import

**Manual:** `rm src/users/user.schma.ts` (old duplicate)

## Test Flow (after env + npm run start:dev)
1. **Register user:**
   ```
   curl -X POST http://localhost:4000/auth/register \
     -H "Content-Type: application/json" \
     -d '{"name": "Test", "email": "test@example.com", "password": "pass123"}'
   ```
2. **Login (expect {access_token}):**
   ```
   curl -X POST http://localhost:4000/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email": "test@example.com", "password": "pass123"}'
   ```

## Flow Summary:
POST /auth/register → hash pw → save User
POST /auth/login → LocalGuard → validate email/hash → JWT sign({sub:_id, email})

**Ready!** Start MongoDB, config .env, run `npm run start:dev`
