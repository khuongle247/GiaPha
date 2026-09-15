import { getSafeContinueUrl } from '../src/utils/safeContinue';

function runFrontendTests() {
  console.log('=== KHỞI ĐỘNG FRONTEND UNIT TESTS: PHASE 4 SAFE CONTINUE & UX LOGIC ===\n');

  let passed = 0;
  let total = 0;

  const assert = (condition: boolean, msg: string) => {
    total++;
    if (!condition) {
      console.error(`❌ FAILED: ${msg}`);
      throw new Error(msg);
    }
    passed++;
    console.log(`✅ [${passed}] PASS: ${msg}`);
  };

  // 1. Safe internal paths
  assert(getSafeContinueUrl('/join?group=ABC') === '/join?group=ABC', '1. /join?group=ABC allowed');
  assert(getSafeContinueUrl('/join?group=ABC&person=P1') === '/join?group=ABC&person=P1', '2. /join?group=ABC&person=P1 allowed');
  assert(getSafeContinueUrl('/f/ho-nguyen/tree') === '/f/ho-nguyen/tree', '3. /f/ho-nguyen/tree allowed');
  assert(getSafeContinueUrl('/dashboard') === '/dashboard', '4. /dashboard allowed');

  // 2. Fallbacks on empty / null / non-string
  assert(getSafeContinueUrl(null) === '/dashboard', '5. null falls back to /dashboard');
  assert(getSafeContinueUrl(undefined) === '/dashboard', '6. undefined falls back to /dashboard');
  assert(getSafeContinueUrl('') === '/dashboard', '7. empty string falls back to /dashboard');
  assert(getSafeContinueUrl('   ') === '/dashboard', '8. whitespace string falls back to /dashboard');

  // 3. Reject external domains
  assert(getSafeContinueUrl('https://evil.example.com') === '/dashboard', '9. https external rejected');
  assert(getSafeContinueUrl('http://evil.example.com') === '/dashboard', '10. http external rejected');

  // 4. Reject protocol-relative and backslash quirks
  assert(getSafeContinueUrl('//evil.example.com') === '/dashboard', '11. protocol-relative // rejected');
  assert(getSafeContinueUrl('///evil.example.com') === '/dashboard', '12. multi-slash /// rejected');
  assert(getSafeContinueUrl('/\\evil.example.com') === '/dashboard', '13. slash-backslash /\\ rejected');

  // 5. Reject pseudo-protocols
  assert(getSafeContinueUrl('javascript:alert(1)') === '/dashboard', '14. javascript pseudo-protocol rejected');
  assert(getSafeContinueUrl('/path?x=javascript:alert(1)') === '/dashboard', '15. javascript query rejected');
  assert(getSafeContinueUrl('data:text/html,<script>alert(1)</script>') === '/dashboard', '16. data URI rejected');
  assert(getSafeContinueUrl('vbscript:msgbox(1)') === '/dashboard', '17. vbscript rejected');

  // 6. Reject URL-encoded bypasses
  assert(getSafeContinueUrl('%2F%2Fevil.example.com') === '/dashboard', '18. encoded // rejected');
  assert(getSafeContinueUrl('%6Aavascript:alert(1)') === '/dashboard', '19. encoded javascript rejected');

  // 7. Duplicate person name disambiguation logic
  const samplePersons = [
    { id: '1', displayName: 'Nguyễn Văn An', generation: 2, birthOrder: 1 },
    { id: '2', displayName: 'Nguyễn Văn An', generation: 2, birthOrder: 2 },
    { id: '3', displayName: 'Nguyễn Văn Bình', generation: 2, birthOrder: 3 },
  ];
  const duplicateNameSet = new Set<string>();
  const counts = new Map<string, number>();
  samplePersons.forEach((p) => {
    const key = `${p.displayName.toLowerCase().trim()}|${p.generation ?? 0}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  counts.forEach((count, key) => {
    if (count > 1) duplicateNameSet.add(key);
  });

  assert(duplicateNameSet.has('nguyễn văn an|2'), '20. duplicate name detection identifies matching names in same generation');
  assert(!duplicateNameSet.has('nguyễn văn bình|2'), '21. unique name is not marked as duplicate');

  console.log(`\n🎉 TẤT CẢ ${passed}/${total} FRONTEND UNIT TESTS ĐÃ PASS 100%!`);
}

runFrontendTests();
