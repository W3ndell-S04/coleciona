# Security Summary

**Reviewed Files**: 22
**Issues Resolved**: 14

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Authentication Bypass | `src/context/AuthContext.tsx` | 182 | Login and signup previously fell back to synthetic local accounts or hardcoded passwords when Supabase auth failed. | High | Fixed | Removed local fallback authentication and hardcoded passwords; errors from `signInWithPassword` and `signUp` now abort the flow and display inline. |
| Session Hydration & Expiration | `src/context/AuthContext.tsx` | 108 | Sessions were hydrated from plaintext `localStorage` and did not reliably clear state on expiration or `SIGNED_OUT`. | High | Fixed | Session state is derived exclusively from `supabase.auth.getSession()` and `onAuthStateChange`, deleting legacy auth keys and clearing user state on `SIGNED_OUT` or null sessions. |
| Role / Demo Mode Isolation | `src/context/CollectionContext.tsx` | 54 | Demo mode shared storage and remote sync paths with authenticated sessions. | High | Fixed | Separated Demo mode into an in-memory-only session (`isDemo`) with cloud sync, uploads, and destructive actions disabled, and keyed `<CollectionProvider>` by user identity. |
| Cross-Account Cache Leakage | `src/context/AuthContext.tsx` | 32 | Browser storage keys and Service Worker caches were global across accounts and persisted after logout. | High | Fixed | Partitioned `localStorage` and counter keys by `userId`, bumped `public/sw.js` cache, excluded cross-origin/auth requests from SW caching, and cleared caches on logout and account switches. |
| Static User ID & Unscoped Queries | `src/lib/supabase.ts` | 85 | Database queries and record imports used a static `usr_default` identifier instead of the signed-in user ID. | High | Fixed | Added `getVerifiedSessionUserId` verification before Supabase queries/mutations and replaced `usr_default` in forms and importers with the active authenticated `user.id`. |
| Hardcoded Credentials & Infrastructure Exposure | `src/lib/supabase.ts` | 4 | Real Supabase URL and anon key were present in `.env.example` and hardcoded as fallbacks in `supabase.ts`, and internal bucket/URL details were shown in settings. | Medium | Fixed | Replaced `.env.example` values with placeholders, removed hardcoded credentials in `src/lib/supabase.ts`, and removed raw URL/bucket details from UI views. |
| Unsafe URL Protocols in Links & Images | `src/utils/urlValidator.ts` | 1 | Dynamic links and images from forms, backups, and database records were rendered directly in `href` and `src` without validating protocols. | High | Fixed | Added `isSafeHttpUrl` and `sanitizeHttpUrl` allowing strictly `http:` and `https:` protocols across `ItemDetailModal`, `WishlistView`, `ItemFormModal`, `WishlistFormModal`, `EditProfileModal`, `ItemCard`, `GalleryView`, and `Header`. |
| Unsafe Print Document Interpolation | `src/components/items/LabelPrintModal.tsx` | 106 | Label printing previously interpolated `innerHTML` and item fields directly into `document.write` without escaping or `noopener,noreferrer`. | High | Fixed | Replaced `document.write` with DOM-only element construction (`createElement`, `textContent`, `importNode`) in an isolated iframe and an `escapeHtml`-escaped Blob fallback opened with `noopener,noreferrer`. |
| Spreadsheet Formula Injection & Unescaped XLS HTML | `src/utils/exporters.ts` | 9 | `.csv` and `.xls` exports wrote raw cell values into spreadsheet outputs without HTML escaping or formula neutralization. | Medium | Fixed | Added `neutralizeSpreadsheetFormula` (prefixing cells starting with `=`, `+`, `-`, `@`, `\t`, `\r`, `\n` with `'`) for CSV/XLS exports and applied `escapeHtml` to every XLS table header and cell. |
| Unrestricted File Uploads | `src/lib/supabase.ts` | 102 | Uploads lacked strict extension and binary file signature validation. | High | Fixed | Restricted uploads to `image/jpeg`, `image/png`, and `image/webp`, verified `.jpg`/`.jpeg`/`.png`/`.webp` extensions, checked image magic bytes to block disguised SVG/HTML files, enforced 5 MB max size, and used `upsert: false`. |
| Prototype Pollution & Unbounded Imports | `src/utils/importers.ts` | 1 | JSON/CSV importers spread arbitrary keys onto records without size limits, key filtering, or strict schema validation. | High | Fixed | Blocked `__proto__`, `constructor`, and `prototype` keys, replaced object spread with explicit allowlisted field mapping, enforced 5 MB / 5,000-record limits, and validated numbers, enums, and URLs. |
| Unvalidated Custom Category Prefixes | `src/views/CustomCategoriesView.tsx` | 22 | Custom category creation allowed arbitrary characters and colliding prefixes with built-in categories. | Low | Fixed | Standardized prefixes to 2–4 uppercase alphanumeric characters (`^[A-Z0-9]{2,4}$`) and blocked collisions with reserved defaults (`AF`, `LV`, `MG`) or existing categories. |
| Unused & Vulnerable Packages | `package.json` | 13 | Unused backend/AI packages and outdated Vite/transitive dependencies triggered 19 security advisories in `bun audit`. | High | Fixed | Removed unused packages (`@google/genai`, `express`, `dotenv`, `@types/express`, `tsx`), upgraded `vite` (`^6.4.6`), `@tailwindcss/vite` (`^4.3.5`), and `autoprefixer` (`^10.7.1`), and pinned patched overrides (`dompurify`, `nanoid`, `postcss`, `source-map-js`), reaching 0 advisories in `bun audit`. |
| External Supabase Configuration | Supabase Dashboard | — | Database RLS and Storage bucket rules must match the client session isolation model. | Medium | Needs Follow-Up | Verify RLS policies on `items`, `wishlist`, `categories`, `profiles` and Storage policies on bucket `itens` in the Supabase dashboard. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Supabase Client Initialization | `src/lib/supabase.ts` | Reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from environment variables only, treating placeholders as unconfigured. |
| Account State Isolation | `src/App.tsx` | Keys `CollectionProvider` with `isDemo ? 'demo-session' : user.id` so switching users or entering Demo mode remounts clean state. |
| Service Worker Caching | `public/sw.js` | Skips caching for cross-origin traffic, `/api/`, `/auth/`, and requests carrying `Authorization` headers; responds to `CLEAR_CACHE` on logout. |
| Dependency Audit | `bun.lock` | `bun audit` checked 239 packages and reported 0 vulnerabilities after updating `package.json` and lockfile. |

## PoC Verification

### Bypassing Login with an Invalid Password or Unconfirmed Account

#### Summary
| Field | Value |
|---|---|
| Issue Type | Authentication Bypass / Silent Fallback |
| Impact | High |
| Affected File | `src/context/AuthContext.tsx:182` |
| Test Scenario | Calling `login('user@example.com', 'wrong-password')` or `signup(...)` when Supabase returns an auth error or `session === null`. |

#### How It Was Fixed
Removed all local fallback user creation and hardcoded fallback credentials. Both `login` and `signup` inspect `error` and `data.session` directly and throw an explicit error or return `needsEmailConfirmation: true` without establishing an authenticated session.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Credentials enter `login` at `src/context/AuthContext.tsx:182` | Trimmed and checked for presence |
| 2 | `supabase.auth.signInWithPassword` returns an error or missing session at `src/context/AuthContext.tsx:194-205` | Error is thrown immediately |
| 3 | `LoginView` catches the error and displays `errorMsg`; `user` remains `null` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Failed logins or unconfirmed signups can no longer establish a synthetic authenticated session.

### Malicious `javascript:` URL in Item Purchase Link or Avatar

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe URL Protocol Rendering |
| Impact | High |
| Affected File | `src/utils/urlValidator.ts:8` |
| Test Scenario | Submitting or importing `javascript:alert(1)` or `data:text/html,...` into `purchase_link`, `link`, `main_photo`, or `avatar_url`. |

#### How It Was Fixed
`isSafeHttpUrl` rejects control characters and parses URLs via `new URL()`, returning `true` only for `http:` and `https:`. Forms reject non-http(s) inputs and all render sites (`ItemDetailModal`, `WishlistView`, `EditProfileModal`, `Header`, `ItemCard`, `GalleryView`, `importers`) pass URLs through `sanitizeHttpUrl`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Untrusted `javascript:alert(1)` enters `ItemFormModal` or `parseJSONBackup` | Passed to `isSafeHttpUrl` / `sanitizeHttpUrl` |
| 2 | `parsed.protocol` evaluates to `'javascript:'` at `src/utils/urlValidator.ts:19` | Returns `false` / empty fallback |
| 3 | `ItemDetailModal` omits the `<a>` element when `safePurchaseLink` is empty | **Handled Safely** |

#### Conclusion
**Fix Verified** - Non-HTTP(S) URLs cannot be saved or rendered into `href` or `src` attributes.

### Formula Injection and Raw HTML in Spreadsheet Exports & Label Printing

#### Summary
| Field | Value |
|---|---|
| Issue Type | HTML Injection & Spreadsheet Formula Injection |
| Impact | High |
| Affected File | `src/utils/exporters.ts:9`, `src/components/items/LabelPrintModal.tsx:106` |
| Test Scenario | Exporting or printing an item named `=HYPERLINK("https://evil.example","x")<img src=x onerror=alert(1)>`. |

#### How It Was Fixed
`exportToCSV` and `exportToExcelTable` prefix formula-triggering cells with `'` via `neutralizeSpreadsheetFormula`, and `exportToExcelTable` escapes all headers and cells via `escapeHtml`. `LabelPrintModal` constructs print DOM elements strictly with `createElement`/`textContent` (zero `document.write`) and uses `escapeHtml` plus `noopener,noreferrer` in the Blob fallback.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload arrives at `exportToCSV` / `exportToExcelTable` / `handlePrint` | Enters cell/DOM sanitizer |
| 2 | `neutralizeSpreadsheetFormula` prefixes leading `=` with `'` and `escapeHtml` escapes `<`/`>` | Neutralized as literal text |
| 3 | `handlePrint` assigns `itemTitle.textContent = labelPrintItem.name` inside isolated iframe | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither spreadsheet exports nor label printing execute injected formulas or markup.

### Prototype Pollution & Disguised SVG Upload

#### Summary
| Field | Value |
|---|---|
| Issue Type | Prototype Pollution & Unrestricted File Upload |
| Impact | High |
| Affected File | `src/utils/importers.ts:60`, `src/lib/supabase.ts:39` |
| Test Scenario | Importing JSON containing `{"__proto__":{"polluted":true}}` or uploading an `.svg`/`.html` payload renamed as `photo.png` with `image/png` MIME type. |

#### How It Was Fixed
`parseJSONBackup` scans JSON keys via a reviver to reject `__proto__`, `constructor`, and `prototype` and builds typed objects explicitly without spread syntax. `uploadPhotoToSupabase` enforces JPEG/PNG/WEBP MIME and extension matching and checks binary magic bytes via `verifyImageMagicBytes`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | JSON payload enters `containsDangerousJsonKeys` (`src/utils/importers.ts:60`); disguised file enters `uploadPhotoToSupabase` (`src/lib/supabase.ts:96`) | Enters parser / signature guard |
| 2 | Forbidden key triggers abort in `parseJSONBackup`; `verifyImageMagicBytes` rejects non-PNG header bytes | Validation returns error immediately |
| 3 | No object pollution or non-raster Storage upload occurs | **Handled Safely** |

#### Conclusion
**Fix Verified** - Prototype-polluting JSON payloads and disguised non-raster uploads are blocked before processing or storage.
