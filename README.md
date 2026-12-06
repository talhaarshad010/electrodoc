# ElectroDoc

Digital Shop Ledger (Khata), Order Book, Bill Book (Excel-style PDF Invoices with signature), and Profit & Loss (Investment Rounds) mobile application for iron manufacturing and wholesale supply.

## Project Structure
- `ElectroDoc/` — React Native CLI (TypeScript) Android & iOS mobile app
- `backend/` — Node.js + Express + MongoDB (Mongoose) REST API (Vercel serverless ready)

## Deploying Backend on Vercel
1. Import this GitHub repository in [vercel.com](https://vercel.com).
2. Set **Root Directory** to `backend`.
3. Add Environment Variable:
   - `MONGO_URL` — your MongoDB Atlas connection URI
   - `MONGO_DB_NAME` — `electrodoc` *(optional, defaults to `electrodoc`)*
4. Ensure MongoDB Atlas **Network Access** allows `0.0.0.0/0` so Vercel serverless functions can connect.
5. Deploy and verify `GET https://<your-vercel-domain>/api/health`.

## Building Android Release APK
1. Update `API_BASE_URL` in `ElectroDoc/src/api/client.ts` to your live Vercel URL (`https://<your-vercel-domain>/api`).
2. Run:
   ```powershell
   cd ElectroDoc/android
   .\gradlew.bat assembleRelease
   ```
