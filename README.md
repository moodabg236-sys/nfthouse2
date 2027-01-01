# NFT ART HOUSE | Cloudflare manual pilot

This repository replaces the PHP runtime for this pilot. It starts empty and does not migrate existing cPanel data. It supports test credits only. Use fictitious identities and images you can publish. No financial or blockchain actions occur. Do not upload real receipts, personal information or bank details.

## First launch

1. Create a private GitHub repository named nft-art-house. If uploading manually, extract the ZIP and upload the files and folders inside. Confirm package.json and wrangler.jsonc appear at the repository root. Never commit secrets, .dev.vars, node_modules, .wrangler or downloaded account data.
2. In Cloudflare, enable R2 for your account and review any billing prompt yourself. Open Workers & Pages, create a Worker by importing an existing Git repository, authorize only this GitHub repository and pick main. Use the Worker name nft-art-house. The site frontend is static and does not need a build command. Use npm run deploy for the deployment command and leave the root at the repository root. Turn off automatic preview deployments until separate test resources are configured.
3. Check that your Worker has a D1 binding named DB and an R2 binding named MEDIA. Wrangler can create both during deployment. If provisioning is unavailable, create a D1 database and a private R2 bucket in the dashboard. For D1 add database_name and database_id to its binding object in wrangler.jsonc. For R2 add bucket_name to its binding. Use the actual values in your account. Commit and redeploy. Do not enable public R2 access. Record the resource names and ID after setup. For repeat deployments you can pin the generated values in the same way. Always use the same resources for this pilot.
4. Under Worker Settings, Variables and Secrets, add two runtime secrets. Generate different random values in a password manager. OWNER_KEY must be at least 20 characters and PILOT_CODE at least 8. Use 32 random characters or more for both. Never put them in GitHub or chat. Deploy the secrets. Keep OWNER_KEY private. Share PILOT_CODE only with invited testers. The site is locked until both are configured.
5. Visit the Worker URL. Complete Owner setup with OWNER_KEY, an invented name, an email and a new test password of at least 12 characters. Save the login. This initializes the D1 tables. Owner setup is one-time. If setup unexpectedly reappears later, check the database binding before doing anything.
6. In a private browser window sign up as an artist with a different test email and PILOT_CODE. The account opens Studio immediately. There is no email verification or recovery. Use Menu to sign in later. Use separate browser sessions for owner and artist. Refresh after switching roles.
7. Artist wallet > Add test funds > download sample receipt, enter 1 and submit the sample. Owner > Studio > Manage wallets & fees > approve once. The artist lists a JPG or PNG under 4 MB at 3.5 test ETH. The default test gas charge leaves 0.998. Owner > Studio > Buy. The artist now has 4.498. Request a test withdrawal of 1 and the net quote is 0.98 at the initial 2 percent fee. Reject it in the owner wallet to release the reserve.

## Data and updates

- public contains UI code and house illustrations. They deploy with the Worker.
- src/worker.js handles authentication, permissions and the manual ledger. migrations/0001.sql defines the initial tables and triggers. It runs at first owner setup. Future schema changes need separate migration steps.
- D1 stores users, sessions, test balances, ledger entries, listings, fees and request records. R2 stores uploaded files using Art/ or Deposit/ plus the corresponding D1 ID, and the shared deposit QR at QR/deposit when the owner uploads one. The Worker checks access on each file. Approved gallery images and sample illustrations are public. Other uploads are restricted to owner and uploader. Uploads keep original metadata. Favorites stay on the viewing device. The shared deposit network defaults to Ethereum. The owner can paste an Ethereum address and upload a QR in admin Settings.
- GitHub stores code only. After linking, push changes to main to deploy. Keep the Worker and its bindings unchanged. Test new versions locally or with separate staging resources. Back up both D1 and R2 before migrations. Rolling back code does not roll back stored data.
- This is for a small invited pilot. The UI returns at most 100 gallery records, 150 dashboard records, 60 ledger entries and 200 artist accounts. It has no production abuse controls, file scanning, automated cleanup, email recovery or payment integrations. Verify costs and security before widening access.

## Developer checks

Use Node 24 and npm ci. Run npm test with local Miniflare D1 and R2, then npx wrangler deploy --dry-run. For interactive local development set both secrets in an untracked .dev.vars file and run npm run dev. Never point tests at production.

[Git integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/) · [Automatic storage provisioning](https://developers.cloudflare.com/workers/wrangler/configuration/#automatic-provisioning)
