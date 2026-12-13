# قريب منك • Android

A standalone Egyptian Arabic companion to [قريب منك](https://qareeb-menk.agamal-halem.chatgpt.site). It uses a bundled, offline RTL interface with Java Android services. It has its own application ID and no dependency on Kanz accounts, data, Gradle project or services.

## للأهل

- اكتب اسمك الأول أو اختار «تخطّي». اضغط «تعديل الاسم» في الصفحة الرئيسية للتعديل أو المسح.
- ابدأ من «قبل أول قعدة» أو اختار موضوع من «القعدات».
- في كل قعدة، حضّر نفسك وجرّب الحوار، وافتح الردود البديلة واتفقوا على خطوة.
- لو خرجت بدري، افتح نفس القعدة عشان تكمّل من آخر خطوة.
- من «التذكيرات» اختار النصيحة اليومية أو ميعاد القعدة أو رسائل الفريق. اضغط «حفظ المواعيد» واسمح بالإشعارات.
- استخدم «جرّب إشعار على الجهاز ده» لاختبار جهازك فقط. مش محتاج تسجّل حساب.

## تقدّمنا سوا

- اضغط «ابدأ المتابعة الأولى». اختار أهم حاجة لاحظتها، وممكن تضيف حاجة تانية لنفس الطفل.
- حدّد عدد الأيام في آخر أسبوع. لو فيه حاجة مقلقاك، جاوب عن مدتها وتأثيرها على اليوم.
- راجع إجاباتك، وجرّب جملة تبدأ بيها الكلام. اختار خطوة لنفسك لو حابب واضغط «احفظ المتابعة».
- جرّب رد واحد من اتنين وشوف السبب. تقدر تتخطّى المتابعة أو التمرين.
- بعد القعدة اختار أقرب وصف لمشاركة ابنك أو بنتك في الكلام.
- افتح «تقدّمنا» لمراجعة المهارات والملاحظات أو تعديلها. مسح الملاحظات بيسيّب إنجازاتك زي ما هي.

## Parent check-ins in 1.2.0

This is an original observation diary for parents of teenagers aged 13–18. It has no clinical validation. It cannot detect or rule out illness or immediate danger. The teen may experience things differently. Ask for their perspective without pressure.

- Choose one or two topics. For the first concern selected, ask about duration at baseline and daily impact each time. The second topic tracks frequency only. Shared time alone has no problem questions.
- Frequency and impact refer to the past seven days. The duration choices are descriptions, not clinical cutoffs. Ongoing concerns or interference with everyday life prompt a suggestion to seek qualified support. Urgent help is available without finishing.
- Review and correct before saving. An optional adult action gets its own follow-up. A parent can mark a partial attempt or no opportunity. No score rewards a child for talking.
- Older records retain their original dates and answers. Missing details stay unknown. The first new check-in after upgrading asks about duration if absent.

### Rationale and limits

[NIMH](https://www.nimh.nih.gov/health/publications/children-and-mental-health) informed the persistence, everyday impact and urgent-help prompts. [UNICEF](https://www.unicef.org/parenting/child-care/11-tips-communicating-your-teen) informed the invitations to listen and the option to defer. [Arabic screening research in Lebanon](https://pubmed.ncbi.nlm.nih.gov/38812016/) illustrates why informant and setting matter. These sources do not validate this app in Egypt. The item wording and suggested actions are original.

The design follows [one question at a time](https://design-system.service.gov.uk/patterns/question-pages/) and [Android touch target guidance](https://developer.android.com/guide/topics/ui/accessibility/apps). Before wider release, observe Egyptian parents with varying reading and phone skills using fictional examples. Check if they can start, choose uncertainty, correct an answer, find urgent support, explain the comparison, and delete the example unaided. Test TalkBack and text scaling on a real device.

### Privacy and progress

One device tracks observations about one child at a time. No child name, free text, diagnosis or risk score is collected. All nine topics and 16 scenarios are built into the APK. The existing name service and notification endpoints do not receive quiz or observation data.

The WebView stores check-ins in qareeb.checkins.v1 separately from the existing parent.v1 progress. Anyone with access to the app can view this history. Clear the child history before switching to a different child. Removing a parent's display name does not clear local observations.

One practice milestone counts for each distinct scenario attempted, even when a parent learns from a different suggested response. Replaying the scenario never adds a second milestone. Completing a conversation is independent of the quiz or survey.

The app repeats the same selected questions with the same seven-day window. Comparisons use the first and most recent observation, and withhold direction for overlapping windows or uncertain answers. The app describes frequency changes without assigning them a clinical meaning. A separate closing prompt captures how much the child participated in that particular conversation. These are parent observations, not a clinical assessment or a claim that the app caused a change.

## Sending a message

Open the [sender](https://qareeb-notes.agamal-halem.chatgpt.site/) with the owner's ChatGPT account. Choose a tip or reminder, write up to 220 characters, and optionally select a time in the browser's local time zone. Review and confirm. Stop publication to remove a message from subsequent syncs. A notification already delivered cannot be recalled. Scheduled entries can be created up to 90 days ahead.

Published content is public. Never include family details. Parents can separately save their first name. Progress, conversations and notification preferences remain on their phones. The feed receives a normal HTTPS request with no user identifier added by the app. Keep the feed host stable across releases.

## Parent names in 1.0.1

In the signed-in dashboard, open **أسماء أولياء الأمور** and select **عرض الأسماء**. The list shows up to 30 names per page. Each installation can save one self-reported name without a login. Entries are unverified and do not indicate push consent or unique people.

The parent may skip the prompt and still use every feature. Saving writes the name to device preferences and posts it to /parent over HTTPS with a random per-installation secret. The server stores only the name in a separate private R2 object keyed by the secret’s SHA-256 digest. An interrupted sync retries via Android JobScheduler. The public feed never lists these records. GET /parents requires the owner's managed sign-in.

Edits and removal use the same secret. To remove the server record, use the in-app option and allow it to sync before uninstalling or clearing app data. Reinstallation generates a new secret and cannot manage older entries.

## Delivery and privacy

- Each device has its own opt-in choices. Android schedules a local inexact alarm for tips and weekly sessions, recalculating after clock changes or restart. Daily advice rotates over 31 entries.
- Android JobScheduler checks the public feed at a requested 15-minute interval when online. Battery restrictions may delay it. This is periodic sync, with no guarantee of immediate delivery. Messages expire after 24 hours. Extended offline periods and force-stopping the app can cause missed notifications.
- The latest 30 items stay in the local inbox. Uninstalling or clearing storage removes local progress. Shared devices share the same progress.
- The native bridge only loads packaged, allowlisted files. Web references and dial links open separately. The sender runs as a Sites Worker with R2 binding BUCKET and a server-only OWNER_EMAIL setting. It trusts the hosting edge to provide the managed identity headers. Do not expose the worker directly through an untrusted proxy. Only the feed and login landing page are accessible anonymously.

## Build and test

Use a recent Android System WebView and Android 8 or newer. Open this directory independently in Android Studio, or run Gradle 8.11.1 with JDK 17 and Android SDK 35.

```sh
gradle :app:assembleDebug
# Or build without Gradle using SDK Platform 35 and Build Tools 35.0.0
ANDROID_HOME=/path/to/sdk bash build-apk.sh
node tests/sender.test.mjs
python -m pip install playwright
python -m playwright install chromium
python tests/guide.py
```

The standalone script produces a test-signed APK in build/preview. Keep signing keys outside Git. Use a stable, privately backed up release key before general distribution. A differently signed preview must be uninstalled first, which clears local data.

The UI suite checks all sessions, persistence, checklists, navigation, screen widths, and a simulated native bridge. Sender tests use in-memory storage and simulated identity, with no live sends. For device QA, grant notifications, try the local test, schedule a tip, restart the phone, verify tapping a notification and check opt-out. Test remote delivery with a separate staging feed before a broad rollout.

The embedded Arabic font is Vazirmatn, licensed under SIL OFL 1.1. See app/src/main/assets/Vazirmatn-LICENSE.txt.
