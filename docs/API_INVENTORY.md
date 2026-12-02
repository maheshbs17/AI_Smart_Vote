# Public API and Integration Inventory

## Scope and selection criteria

The source reviewed is the community-curated
[public-apis repository](https://github.com/public-apis/public-apis) and its
[README](https://github.com/public-apis/public-apis/blob/master/README.md).
The repository is MIT-licensed, but that license applies to the directory,
not to the services listed in it. Each provider has separate terms, data
licenses, quotas, and privacy conditions. A `No` in its Auth column does not
establish that a service is safe, reliable, unrestricted, or suitable for
citizen data.

Selection rule: do not send EPIC, biometrics, OTPs, precise citizen location,
passwords, or confidential election information to an external API. Use
local validation and the application's existing backend/database when an
external service is unnecessary. Address and location records are personal
data even when they are not explicitly listed above.

## Implemented or retained integrations

| Service | Official URL and endpoint | Authentication and free limits | License, privacy, and reliability | Integration and verification |
|---|---|---|---|---|
| Browser Geolocation API | [W3C Geolocation](https://www.w3.org/TR/geolocation/); `navigator.geolocation.getCurrentPosition()` | Browser/OS permission; no API key or service quota. Browser/device behavior and permission policy apply. | No provider data license. Coordinates are sensitive. The app requests them only after a user action, keeps them in component memory, and does not persist them. | Frontend only; no continuous tracking. Permission denial has a manual-entry fallback. Tested denial and consent gating in frontend tests; no synthetic GPS-success result is claimed. |
| Nominatim-compatible geocoder | [Nominatim API](https://nominatim.org/release-docs/latest/api/Overview/); an approved self-hosted reverse endpoint is configured by server-only `NOMINATIM_REVERSE_URL`. Request format is `/reverse?format=jsonv2&lat={lat}&lon={lon}&zoom=18&addressdetails=1`. | No key for a self-hosted instance. The public `nominatim.openstreetmap.org` policy allows at most 1 request/second, requires an identifying User-Agent and attribution, and is best-effort. | OSM data is ODbL with attribution/share-alike requirements. [Public-service policy](https://operations.osmfoundation.org/policies/nominatim/) says not to submit personal or confidential data; the public service is not approved for citizen coordinates. It has limited capacity and no SLA. | Supported only when `LOCATION_PROVIDER=nominatim`, `LOCATION_PROVIDER_APPROVED=true`, and an approved HTTPS endpoint is configured. The public OSM host is rejected. A prior public-landmark probe returned HTTP 403; a later one-request probe with an identifying User-Agent returned HTTP 200 for the Taj Mahal. This variability is not a reliability guarantee, and the privacy policy still makes the public service inappropriate for precise citizen coordinates. |
| Geoapify reverse geocoding | [Reverse Geocoding API](https://apidocs.geoapify.com/docs/geocoding/reverse-geocoding/); `https://api.geoapify.com/v1/geocode/reverse?lat={lat}&lon={lon}&format=json&apiKey={server-key}`. | API key required. The current [Free plan](https://www.geoapify.com/pricing/) lists 3,000 credits/day, up to 5 requests/second, and no credit card; quotas and terms can change. | Geoapify's [privacy notice](https://www.geoapify.com/privacy-policy/) says API request bodies, headers, IP addresses, and timestamps are retained; successful request data is generally retained up to 24 hours. Review current privacy, legal, retention, and data-processing terms before sending precise coordinates. OSM-derived data attribution requirements also apply. | FastAPI adapter only; the API key remains server-side. It is disabled unless `LOCATION_PROVIDER=geoapify`, `GEOAPIFY_API_KEY` is set, and `LOCATION_PROVIDER_APPROVED=true`. Citizen consent names Geoapify and links its privacy notice. Provider failures fall back to manual entry; no second provider is contacted without separate consent. No live request was made because no key or approval is configured. |
| Geoapify static map preview | [Static Maps API](https://apidocs.geoapify.com/docs/maps/static/); `https://maps.geoapify.com/v1/staticmap?style=osm-carto&center=lonlat:{lon},{lat}&zoom=15&apiKey={server-key}`. FastAPI returns the image from `/api/v1/locations/map-preview`. | Uses the same server-side Geoapify API key; pricing/limits are subject to the [current plan](https://www.geoapify.com/pricing/). | Static image preview only, not an interactive map. Precise center coordinates are sent to Geoapify after consent. Visible Geoapify and OpenStreetMap attribution is included. | Browser requests image bytes from FastAPI; no map-provider URL or API key is exposed to the browser. Disabled unless Geoapify is approved/configured. Missing provider, timeout, invalid response, or quota errors leave manual location entry available. No live map request was made. |
| Supabase Auth (existing) | [Auth API](https://supabase.com/docs/guides/auth); SDK uses phone OTP for citizen registration/login, optional email OTP after email linking, and email/password for officials. | Browser publishable key; project phone/SMS provider settings and custom SMTP apply. Delivery quotas/terms depend on configured providers. | Supabase service terms, SMS gateway terms, and Resend email privacy/retention terms apply. Providers receive the destination phone/email and OTP delivery content. OTPs and access tokens are not sent to FastAPI as body data. | Browser uses only the publishable key. Prior read-only settings showed email enabled and phone disabled; no OTP sends or genuine email/SMS delivery tests have been run. FastAPI verifies confirmed Auth phone/email using the replacement server-only secret, which remains a blocker for live profile registration. |
| `python-phonenumbers` (local library) | [Project and license](https://github.com/daviddrysdale/python-phonenumbers); no network endpoint. | No key, account, API quota, or external call. | Apache-2.0. Number parsing uses bundled numbering metadata; it can validate format/type, not prove ownership or service. | Used to validate the Indian mobile format locally; Supabase Auth and FastAPI introspection verify ownership. It does not determine eligibility. Synthetic valid-mobile, foreign-number, and landline cases are covered by backend tests. |
| `email-validator` (local library) | [Project and license](https://github.com/JoshData/python-email-validator); no network endpoint. | No key or API quota. Deliverability/DNS checks are disabled in registration validation. | Unlicense/public-domain dedication. Syntax validation does not prove mailbox access. No email address is sent to a validation vendor. | Used locally to validate optional email linking requests; Supabase Auth and FastAPI confirm mailbox ownership. Invalid syntax is covered by schema validation. |
| Consent records (application-owned) | FastAPI consent routes and Supabase PostgreSQL records; no third-party endpoint. | Supabase Auth session and backend authorization. | Consent history follows the project's database access and retention controls. | Keep biometric consent capture/withdrawal in the application. Do not send consent records to a third-party consent API. |

### Geocoder and map safety defaults

`LOCATION_PROVIDER=disabled` and `LOCATION_PROVIDER_APPROVED=false` are the
defaults. For Geoapify, set `LOCATION_PROVIDER=geoapify`, configure
`GEOAPIFY_API_KEY` in the server-only environment, and set
`LOCATION_PROVIDER_APPROVED=true` only after a privacy/legal review. The
explicit consent checkbox identifies Geoapify and links its privacy notice.
For Nominatim, use an approved self-hosted HTTPS endpoint and the equivalent
operator approval setting; the public OSM service is blocked. The map uses a
server-proxied Geoapify static preview, not a direct browser embed or an
interactive map. External failures return safe errors and manual entry is the
fallback; the backend never silently sends coordinates to another provider.
Reverse-geocode address responses are cached for five minutes in process,
keyed by an ephemeral HMAC of coordinates; only whitelisted address fields
are retained and cache state is not persisted. Rate limiting and caching are
process-local, not distributed. No precise coordinate is persisted.

## Relevant repository entries not selected

| Category and repository entry | Repository auth metadata / official URL | Decision |
|---|---|---|
| India geography: [India LGD Index](https://india-lgd-index-api.vercel.app/docs) | Listed as no-key; community-hosted documentation. | Not used as authoritative geography. The repository entry alone does not establish LGD provenance/version, complete coverage, license, quota, SLA, or privacy terms. Use a versioned official LGD source after verification and import it locally. |
| India PIN lookup: [MyPincode](https://mypincode.live), [SearchPinCode](https://searchpincode.in/api), [PostalPinCode](http://www.postalpincode.in/Api-Details), and [Indian Pincode](https://indianpincode.com/) | Listed as no-key; provider-operated services. | Not selected. Endpoint limits, dataset freshness, license, provenance, privacy, and service guarantees are not established by the directory. Do not send citizen address data to these providers. |
| Government data: [Open Government, India](https://data.gov.in/) | Repository lists `apiKey`; individual resources have their own identifiers and terms. | Preferred official discovery/source option, but no API key/resource was provided and no authoritative location dataset was imported. Obtain dataset-specific license, provenance, update schedule, API limits, and authorization before use. |
| Government gateway: [API Setu](https://www.apisetu.gov.in/) | Repository lists no auth for the portal; each underlying API can have separate onboarding, credentials, consent, and terms. | Not a universal free API and not an electoral-eligibility endpoint. Do not use any identity/KYC API without official authorization and a legal/privacy review. |
| Phone: [Numverify](https://numverify.com/), [Phone Validation](https://www.abstractapi.com/phone-validation-api), [Veriphone](https://veriphone.io) | API key required per repository; free quotas and current commercial terms are provider-specific. | Rejected: phone numbers are optional unverified contact data; local format validation avoids sending them to another recipient. |
| Email: [Mailboxlayer](https://mailboxlayer.com/) | API key required per repository; quota/plan is provider-specific. | Rejected: email syntax is validated locally and Supabase Auth handles email OTP confirmation; no third-party mailbox probe is needed. |
| OTP: [GetOTP](https://otp.dev/en/docs/) and other passwordless vendors | API key required per repository; delivery and plan limits vary. | Rejected: citizen authentication uses Supabase Auth OTP and the configured Supabase SMS/SMTP providers, not a second OTP system. |
| Face: [Cloudmersive](https://www.cloudmersive.com/image-recognition-and-processing-api), [Hirak FaceAPI](https://faceapi.hirak.site/), [SkyBiometry](https://skybiometry.com/documentation/), and [OpenVisionAPI](https://openvisionapi.com) | Keyed providers are listed for several options; OpenVisionAPI is listed without a key. The public-apis listing does not establish all quotas, model licenses, retention terms, or operator security. | None selected. Do not upload face images or embeddings to these services. Keep face/liveness processing local and fail explicitly when approved models are unavailable. |
| Iris | The repository has no clearly suitable iris-recognition/liveness API. `Irisnet` is image-content moderation, not iris biometric recognition. | No external iris service selected. Use only a locally deployed, licensed, reviewed implementation; never report a successful match when unavailable. |
| Translation: [LibreTranslate](https://libretranslate.com/docs) | Listed as no auth; hosted limits, uptime, data retention, and terms are deployment-specific. | Not selected. English/Kannada/Hindi UI strings are local; no citizen-entered text needs cloud translation. A private instance could be evaluated for non-sensitive static content. |
| Security: [HaveIBeenPwned](https://haveibeenpwned.com/API/v3) and other security listings | HIBP requires a key according to the repository; other listings have distinct scopes and terms. | No third-party security API is needed for current workflows. Never send a password, OTP, EPIC, biometric, or confidential election record to a breach/scoring API. Use local cryptography, JWT validation, database controls, and security tests. |

## Indian datasets and electoral data

The repository does not establish a complete, verified official Indian
state/district/sub-district/city/village/PIN dataset. The official
[Local Government Directory](https://lgdirectory.gov.in/) and
[data.gov.in](https://data.gov.in/) are potential sources, and the
[India Post PIN lookup](https://www.indiapost.gov.in/VAS/Pages/FindPinCode.aspx)
is an official lookup source. The project's location tables are still empty.
Attempts to fetch these government sites from this environment were blocked
by the web-fetch network policy; that is not evidence that the services are
down and no dataset was retrieved or imported. Obtain a complete, legally
reusable, versioned official export and its source metadata/update procedure
from the relevant data owner. The import must preserve official LGD/postal
codes and parent relationships, then be validated against source row counts
and checksums before activation. Do not treat GPS, postal codes, third-party
geography APIs, API Setu, or address matching as electoral-roll or
voting-eligibility evidence. No unofficial API is used for eligibility or
polling-station assignment.

## Verification results and remaining configuration

- The public Nominatim endpoint returned HTTP 403 in an earlier public
  landmark probe and HTTP 200 in a later one-request probe with an identifying
  User-Agent and Taj Mahal coordinates. These are isolated public-landmark
  observations only, not a reliability guarantee or approval to send citizen
  coordinates; no citizen coordinates were used.
- Local email syntax and optional mobile-number validation are exercised by
  backend registration tests.
- Browser geolocation permission denial and consent-before-provider-access
  are covered by frontend tests. No fabricated coordinates, geocoder response,
  or biometric success is used.
- Provider approval/key guards and the manual fallback are tested locally.
  Geoapify's API response, geocoding, static-map display, quotas, and live
  connectivity are **not verified** because no credentials are configured.
- Supabase OTP hosted auth delivery, role-specific database RLS, official
  geography imports, provider
  map display, and hosted location-provider availability remain unverified
  because credentials, approved provider configuration, and official data
  were not supplied.
- To enable the managed provider, configure `LOCATION_PROVIDER=geoapify`,
  server-only `GEOAPIFY_API_KEY`, and `LOCATION_PROVIDER_APPROVED=true` after
  privacy/legal approval. Alternatively, configure an approved self-hosted
  Nominatim-compatible endpoint. All location provider requests go through
  FastAPI; leave providers disabled otherwise.
