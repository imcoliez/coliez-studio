// Cay dukkaninin ekrani ve alinan gorunuslerin giydirilmesi. Mantik oyun-dukkan.js'te, renkler css/oyun-dukkan.css'te.
(function (root) {
  'use strict';
  const S = root.ACODUKKAN, D = root.ACOCIZIM, C = root.ACOCERCEVE, LV = root.ACSEVIYE;
  if (!S || !D || !C || !root.document) return;
  const doc = root.document;
  // 64'luk figurun ustune cizilir; hepsi sabit cizim, disaridan metin girmez
  const GIYIM = {
    sapka: {
      kasket: '<path d="M15 18C14 8 22 3 33 3s18 6 17 14z" fill="#75624d"/><path d="M33 3c2 4 3 9 3 14M22 6c-3 4-4 8-4 11" fill="none" stroke="#5a4a39" stroke-width="1.200"/><path d="M11 20q8-7 27-4.500 1 3-3 4-12-1.500-22 2.500-2-.500-2-2z" fill="#4a3c2e"/>',
      bere: '<path d="M13 15C12 7 21 3 32 3s22 3 20 9c-1 4-9 5-19 5s-19 2-20-2z" fill="#b3384c"/><path d="M32 3.500V1" stroke="#b3384c" stroke-width="2.200" stroke-linecap="round"/><path d="M17 16.500q14-4 30-1" fill="none" stroke="#7d2233" stroke-width="2.600" stroke-linecap="round"/>',
      asci: '<path d="M19 12c-6-1-6-9 1-9 2-3 8-3 11-1 3-2 9-2 11 1 8 0 8 8 2 9v6H19z" fill="#f8faff"/><path d="M19 13.500h25V18H19z" fill="#d5deef"/><path d="M26 6v5M32 5v6M38 6v5" stroke="#c4cfe4" stroke-width="1.200" stroke-linecap="round"/>',
      fotr: '<path d="M20 16C20 6 23 3 27 4q5 2 10 0c4-1 7 2 7 12z" fill="#3b4256"/><path d="M20 12.500h24V16H20z" fill="#d9582b"/><path d="M8 17q24-5 48 0-2 4-24 4T8 17z" fill="#2b3142"/>',
      tac: '<path d="M17 18L14 5l9 6 9-9 9 9 9-6-3 13z" fill="#ffcf4d" stroke="#c8901a" stroke-width="1.200" stroke-linejoin="round"/><circle cx="32" cy="13" r="2" fill="#e5483c"/><circle cx="23" cy="14.500" r="1.400" fill="#4c8bf5"/><circle cx="41" cy="14.500" r="1.400" fill="#4c8bf5"/>',
      hasir: '<path d="M20 15C20 6 24 3 32 3s12 3 12 12z" fill="#e8c67a"/><path d="M20 12h24v4H20z" fill="#b3384c"/><path d="M6 17.500q26-6 52 0-3 4.500-26 4.500T6 17.500z" fill="#dcb35f"/><path d="M12 18.500q20-3.500 40 0M24 7q8-2.500 16 0" fill="none" stroke="#b98a3c" stroke-width="1"/>',
      silindir: '<path d="M20 1h24l-2 16H22z" fill="#39435f" stroke="#8fa3cd" stroke-width="1"/><path d="M21.700 12h20.600l-.6 5H22.300z" fill="#b3384c"/><path d="M12 17q20-4 40 0-2 4-20 4T12 17z" fill="#28314a" stroke="#8fa3cd" stroke-width="1"/><path d="M24.500 3l1 8" stroke="#4b5678" stroke-width="1.600" stroke-linecap="round"/>',
      korsan: '<path d="M8 19C10 9 20 3 32 3s22 6 24 16q-11-5-24-5T8 19z" fill="#2c3653"/><path d="M8 19C10 9 20 3 32 3s22 6 24 16" fill="none" stroke="#ffcf4d" stroke-width="1.400"/><path d="M26 6l12 7M38 6l-12 7" stroke="#f4f7fd" stroke-width="1.500" stroke-linecap="round"/><circle cx="32" cy="8" r="3" fill="#f4f7fd"/><path d="M30.500 10h3v2h-3z" fill="#f4f7fd"/><circle cx="30.900" cy="8" r=".8" fill="#141a2c"/><circle cx="33.100" cy="8" r=".8" fill="#141a2c"/>',
      kovboy: '<path d="M21 15q0-11 5-11 3 0 6 2 3-2 6-2 5 0 5 11z" fill="#a8662f"/><path d="M20.500 12.500h23V16h-23z" fill="#5a2f12"/><path d="M4 13q6 2.500 14 2.500h28q8 0 14-2.500-2 8.500-28 8.500T4 13z" fill="#8a4f22"/><path d="M8 16q24 6 48 0" fill="none" stroke="#c98a4f" stroke-width="1" stroke-dasharray="2 1.500"/><path d="M32 12l.9 1.800 2 .2-1.500 1.300.4 2-1.800-1-1.800 1 .4-2-1.500-1.300 2-.2z" fill="#ffcf4d"/>',
      parti: '<g transform="translate(7.7 4.3) scale(.76)"><path d="M32-6L20 18q12 4 24 0z" fill="#ff5c9a"/><path d="M28 2l9 3M25 8.500l15 5M22 14.500l12 4" stroke="#ffe14d" stroke-width="2.400"/><path d="M20 18q12 4 24 0" fill="none" stroke="#6de3ff" stroke-width="2.600" stroke-linecap="round" stroke-dasharray="1 3.200"/><circle cx="32" cy="-6" r="3.400" fill="#6de3ff"/><circle cx="30.800" cy="-7" r="1" fill="#fff"/></g>',
      buyucu: '<g transform="translate(7.7 4.3) scale(.76)"><path d="M19 15Q26 8 27-1q1-6 13-7-7 4-3 12 2 6 8 11z" fill="#4a34a8"/><path d="M20 11.500q12 4 23.500 0l2 4q-13 4-27 0z" fill="#ffcf4d"/><path d="M8 17q24-6 48 0-2 5-24 5T8 17z" fill="#38268a"/><path d="M32 0l.8 1.700 1.800.2-1.300 1.200.3 1.800-1.600-.9-1.600.9.300-1.800-1.300-1.200 1.800-.2z" fill="#ffe89a"/><circle cx="35" cy="9" r="1" fill="#ffe89a"/><circle cx="28" cy="7" r=".8" fill="#fff"/></g>',
      fes: '<path d="M20 17L23 2q9-3 18 0l3 15q-12 4-24 0z" fill="#c8263a"/><path d="M23 2q9-3 18 0-9 3-18 0z" fill="#e5485a"/><path d="M32 1.500q12 0 15 6v6" fill="none" stroke="#ffcf4d" stroke-width="1.400"/><path d="M45 13h4l.8 6h-5.600z" fill="#ffcf4d"/><path d="M20.500 15q11.500 3.500 23 0" fill="none" stroke="#8c1426" stroke-width="1.600"/>',
      baret: '<path d="M15 17Q15 3 32 3t17 14z" fill="#ffc21f"/><path d="M28 3.200h8V17h-8z" fill="#ffdc6b"/><path d="M11 17q21-4 42 0 1 3.500-2 3.500-19-3-38 0-3 0-2-3.500z" fill="#e09a00"/><circle cx="32" cy="11" r="3" fill="#fff"/><path d="M30.800 9.600l3 1.400-3 1.400z" fill="#1f5fd0"/>',
      viking: '<path d="M17 13Q5 12 5-2q5 8 14 7zM47 13q12-1 12-15-5 8-14 7z" fill="#f4ecd8" stroke="#a8946a" stroke-width="1"/><path d="M15 18Q15 3 32 3t17 15z" fill="#8f9bb5"/><path d="M29.500 3h5v15h-5z" fill="#c8901a"/><path d="M14 15.500q18-4 36 0v4q-18-4-36 0z" fill="#c8901a"/><g fill="#fff3c4"><circle cx="19" cy="17" r="1"/><circle cx="26" cy="16" r="1"/><circle cx="38" cy="16" r="1"/><circle cx="45" cy="17" r="1"/></g>',
      astronot: '<path d="M12 21Q10 0 32 0t20 21l-5 1Q46 6 32 6T17 22z" fill="#f4f7fd" stroke="#9fb0cc" stroke-width="1"/><path d="M17 20Q18 6 32 6t15 14" fill="none" stroke="#5f8ff5" stroke-width="1.600"/><circle cx="32" cy="3" r="1.600" fill="#e5483c"/><path d="M47 5l5-5" stroke="#9fb0cc" stroke-width="1.400"/><circle cx="52.500" cy="-.5" r="1.700" fill="#ffcf4d"/>',
      ejder: '<path d="M20 15Q10 10 12-4q6 6 14 9zM44 15q10-5 8-19-6 6-14 9z" fill="#ffcf4d" stroke="#a85f08" stroke-width="1"/><path d="M16 18q1-12 16-12t16 12q-16-5-32 0z" fill="#1f9a5a"/><path d="M27 7l2.500-6L32 6l2.500-5L37 7q-5-1-10 0z" fill="#e5483c"/><g fill="#7fe0a5"><circle cx="24" cy="12" r="1.300"/><circle cx="32" cy="10.500" r="1.300"/><circle cx="40" cy="12" r="1.300"/></g><path d="M14 4l4 1.500M50 4l-4 1.500" stroke="#a85f08" stroke-width="1"/>',
      defne: '<path d="M14 19Q14 8 28 5M50 19Q50 8 36 5" fill="none" stroke="#c8901a" stroke-width="1.400"/><g fill="#5fc36b" stroke="#2b7d3c" stroke-width=".7"><path d="M14 18q-5-3-4-7 5 2 4 7zM16 13q-3-5 0-8 4 4 0 8zM20 9q-1-5 3-7 2 5-3 7zM25 6.500q1-5 5-5 0 5-5 5zM50 18q5-3 4-7-5 2-4 7zM48 13q3-5 0-8-4 4 0 8zM44 9q1-5-3-7-2 5 3 7zM39 6.500q-1-5-5-5 0 5 5 5z"/></g>',
      klaket: '<path d="M16 8h32v11H16z" fill="#1b2136" stroke="#dfe9ff" stroke-width="1.200"/><path d="M16 8L46 1l1 4.500L17 12z" fill="#f4f7fd"/><path d="M21 6.900l3.500 3.400M28 5.200l3.500 3.400M35 3.600L38.500 7M42 2l3.500 3.400" stroke="#1b2136" stroke-width="2.600"/><path d="M20 15h10M34 15h10" stroke="#8fb4ff" stroke-width="1.400" stroke-linecap="round"/>',
      hale: '<ellipse cx="32" cy="5.500" rx="14" ry="3.600" fill="none" stroke="#fff3b8" stroke-width="4" opacity=".45"/><ellipse cx="32" cy="5.500" rx="14" ry="3.600" fill="none" stroke="#ffd23f" stroke-width="2"/><path d="M12 3l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM52 9l.8 1.600 1.700.800-1.700.8L52 13.800l-.8-1.600-1.700-.8 1.700-.8z" fill="#ffe89a"/>',
    },
    gozluk: {
      yuvarlak: '<g fill="#dfe9ff" fill-opacity=".16" stroke="#14213f" stroke-width="1.800"><circle cx="25" cy="33" r="6.500"/><circle cx="39" cy="33" r="6.500"/><path d="M31.500 32q.5-1 1 0M18.500 32l-3-1M45.500 32l3-1" fill="none"/></g>',
      kemik: '<g fill="#dfe9ff" fill-opacity=".14" stroke="#14213f" stroke-width="2.800" stroke-linejoin="round"><rect x="18" y="26.500" width="13" height="12.500" rx="3"/><rect x="33" y="26.500" width="13" height="12.500" rx="3"/><path d="M31 31h2M18 30h-3M46 30h3"/></g>',
      uc: '<path d="M16 27h32v10q0 3-3 3h-6q-3 0-4.500-3-1.200-2-2.500-2t-2.500 2Q28 40 25 40h-6q-3 0-3-3z" fill="#f4f7fd"/><rect x="18.500" y="29.500" width="11" height="8" rx="1.500" fill="#e5483c" fill-opacity=".85"/><rect x="34.500" y="29.500" width="11" height="8" rx="1.500" fill="#29b6d8" fill-opacity=".85"/>',
      gunes: '<path d="M15 28h34" stroke="#0b1222" stroke-width="2.600" stroke-linecap="round"/><path d="M18 28h13v5q-.5 7-6.500 7T18 33zM33 28h13v5q-.5 7-6.500 7T33 33z" fill="#0b1222"/><path d="M20.500 35l4.500-5M35.500 35l4.500-5" stroke="#7fa4e8" stroke-width="1.600" stroke-linecap="round"/>',
      monokl: '<circle cx="39" cy="33" r="7" fill="#dfe9ff" fill-opacity=".18" stroke="#ffcf4d" stroke-width="2"/><path d="M45.500 36q3 7 0 14" fill="none" stroke="#ffcf4d" stroke-width="1.200" stroke-dasharray="1.500 1.200"/>',
      kalp: '<path d="M31 32h2" stroke="#a3122f" stroke-width="2"/><g fill="#ff5c7c" fill-opacity=".85" stroke="#a3122f" stroke-width="1.600" stroke-linejoin="round"><path d="M24.500 40.500C18 36 16.500 33 17.500 29.800c1.200-3.400 5.500-3.400 7-.5 1.500-2.900 5.800-2.900 7 .5 1 3.200-.5 6.200-7 10.700z"/><path d="M39.500 40.500C33 36 31.500 33 32.500 29.800c1.200-3.400 5.500-3.400 7-.5 1.500-2.900 5.800-2.900 7 .5 1 3.200-.5 6.200-7 10.700z"/></g>',
      yildiz: '<path d="M31 33h2" stroke="#a87508" stroke-width="2"/><g fill="#ffd23f" fill-opacity=".88" stroke="#a87508" stroke-width="1.400" stroke-linejoin="round"><path d="M24.500 25l2.300 5 5.400.7-4 3.700 1 5.400-4.700-2.600-4.700 2.600 1-5.400-4-3.700 5.400-.7z"/><path d="M39.500 25l2.300 5 5.400.7-4 3.700 1 5.400-4.700-2.600-4.700 2.600 1-5.400-4-3.700 5.400-.7z"/></g>',
      kayak: '<path d="M13 32h38" stroke="#d9582b" stroke-width="5"/><rect x="16" y="25" width="32" height="15.500" rx="7" fill="#22304f" stroke="#f4f7fd" stroke-width="2"/><path d="M19 32.500q0-5 5-5h16q5 0 5 5t-6 5.500q-3.500 0-7-2-3.500 2-7 2-6 0-6-5.500z" fill="#ff9a3d" fill-opacity=".85"/><path d="M22 34l5-5M26.500 35l5-5.500" stroke="#ffe6c4" stroke-width="1.500" stroke-linecap="round"/>',
      kedigoz: '<path d="M31 32h2" stroke="#c8326a" stroke-width="2"/><g fill="#ffd9ea" fill-opacity=".35" stroke="#e0457f" stroke-width="2.400" stroke-linejoin="round"><path d="M31 32q0 7.500-6.500 7.500T17 33l-3-7q8 1.500 11 1.500 6 0 6 4.500zM33 32q0 7.500 6.500 7.500T47 33l3-7q-8 1.500-11 1.500-6 0-6 4.500z"/></g><g fill="#fff"><circle cx="16.500" cy="28" r=".9"/><circle cx="47.500" cy="28" r=".9"/></g>',
      dalgic: '<path d="M12 32h40" stroke="#0f5a6e" stroke-width="5"/><path d="M50 32q6 0 6-7V8" fill="none" stroke="#ffb23e" stroke-width="3" stroke-linecap="round"/><rect x="15" y="24" width="34" height="17" rx="8" fill="#8be4ff" fill-opacity=".45" stroke="#ffb23e" stroke-width="2.800"/><path d="M29.500 41q2.500-5 5 0" fill="none" stroke="#ffb23e" stroke-width="2.400"/><path d="M20 35l6-7M25 36.500l5-6" stroke="#fff" stroke-width="1.700" stroke-linecap="round" opacity=".8"/>',
      gokkusagi: '<path d="M31 32h2" stroke="#fff" stroke-width="2"/><g stroke="#fff" stroke-width="1.600" fill-opacity=".85"><path d="M17 33a7.500 7.500 0 0 1 15 0z" fill="#ff5a6e"/><path d="M17 33a7.500 7.500 0 0 0 15 0z" fill="#ffc93e"/><path d="M32.500 33a7.500 7.500 0 0 1 15 0z" fill="#3ec9ff"/><path d="M32.500 33a7.500 7.500 0 0 0 15 0z" fill="#8f6bff"/></g><path d="M20.500 30.500l3-2.500M36 30.500l3-2.500" stroke="#fff" stroke-width="1.500" stroke-linecap="round"/>',
      pilot: '<path d="M29 29q3-2.500 6 0M18 28L12 26.500M46 28l6-1.500" fill="none" stroke="#ffcf4d" stroke-width="1.600"/><g fill="#2f6f8a" fill-opacity=".85" stroke="#ffcf4d" stroke-width="1.700"><path d="M17 27.500q7-2 13 1 0 11-6.500 11.500T17 27.500zM47 27.500q-7-2-13 1 0 11 6.500 11.500T47 27.500z"/></g><path d="M20 30.500l3-1.500M37 30.500l3-1.500" stroke="#fff" stroke-width="1.500" stroke-linecap="round"/>',
      yarim: '<g fill="#e6f2ff" fill-opacity=".3" stroke="#cfd9ea" stroke-width="1"><path d="M17 31h13.500q0 8-6.700 8T17 31zM33.500 31H47q0 8-6.800 8t-6.700-8z"/></g><path d="M15.500 30.500H31q1-1.500 2 0h15.500" fill="none" stroke="#8c2438" stroke-width="3" stroke-linecap="round"/>',
      neon: '<g fill="#1b1040" fill-opacity=".75" stroke-width="2.200" stroke-linejoin="round"><path d="M15.500 27h15l-2 11h-11z" stroke="#ff4fd0"/><path d="M33.500 27h15l-2 11h-11z" stroke="#46e0ff"/></g><path d="M30 29.500h4" stroke="#ffe14d" stroke-width="2"/><path d="M19 30.500h7M37.500 30.500h7M19.700 34h5M38 34h5" stroke="#6dffc4" stroke-width="1.300" stroke-linecap="round"/>',
      buharli: '<path d="M11 30q21-4 42 0" fill="none" stroke="#5a3a20" stroke-width="4"/><g stroke="#b87333" stroke-width="3" fill="#8fd6c0" fill-opacity=".65"><circle cx="24" cy="33" r="7.500"/><circle cx="40" cy="33" r="7.500"/></g><g fill="#ffcf4d"><circle cx="24" cy="25.300" r="1"/><circle cx="24" cy="40.700" r="1"/><circle cx="16.300" cy="33" r="1"/><circle cx="40" cy="25.300" r="1"/><circle cx="40" cy="40.700" r="1"/><circle cx="47.700" cy="33" r="1"/></g><path d="M20.500 32l3-3.500M36.500 32l3-3.500" stroke="#fff" stroke-width="1.400" stroke-linecap="round"/>',
      lazer: '<rect x="13" y="27" width="38" height="9.500" rx="4.700" fill="#1b2136" stroke="#8fa3cd" stroke-width="1.400"/><path d="M17 31.700h30" stroke="#ff2d4d" stroke-width="3.600" stroke-linecap="round"/><path d="M18 31.700h28" stroke="#ffd3da" stroke-width="1.200" stroke-linecap="round"/><path d="M50 31.700l12 3" stroke="#ff2d4d" stroke-width="1.800" stroke-linecap="round" opacity=".8"/>',
      piksel: '<path d="M14 28h36v3h-3v3h-2v3h-2v2h-7v-2h-2v-3h-4v3h-2v2h-7v-2h-2v-3h-2v-3h-3z" fill="#0b1222"/><path d="M20 31h3v3h-3zM23 34h3v3h-3zM36 31h3v3h-3zM39 34h3v3h-3z" fill="#f4f7fd"/>',
      renk: '<path d="M15 29h34" stroke="#0b1222" stroke-width="2.200" stroke-linecap="round"/><path d="M17.500 29h13.500v4.500q-.5 7-6.700 7t-6.800-7z" fill="#ff8a2b" fill-opacity=".85" stroke="#0b1222" stroke-width="1.600"/><path d="M33 29h13.500v4.500q-.5 7-6.800 7t-6.700-7z" fill="#1fb6c9" fill-opacity=".85" stroke="#0b1222" stroke-width="1.600"/><path d="M20.500 35l4-4.500M36 35l4-4.500" stroke="#fff" stroke-width="1.400" stroke-linecap="round" opacity=".8"/>',
      vizor: '<path d="M13 28.500q19-6 38 0l-1.500 8.500q-3 3-9 3-4 0-5.500-3h-6q-1.500 3-5.500 3-6 0-9-3z" fill="#0d1736" stroke="#8fb4ff" stroke-width="1.400"/><path d="M16.500 31q15.500-4 31 0" fill="none" stroke="#5ff2ff" stroke-width="2.400" stroke-linecap="round"/><path d="M19 35.500h7M38 35.500h7" stroke="#b46bff" stroke-width="1.800" stroke-linecap="round"/>',
    },
    kiyafet: {
      papyon: '<path d="M32 51.500l-8-4v8zM32 51.500l8-4v8z" fill="#e5483c" stroke="#a02c23" stroke-width="1" stroke-linejoin="round"/><circle cx="32" cy="51.500" r="2" fill="#a02c23"/>',
      atki: '<path d="M16.500 45q15.500 8.500 31 0l1 4.500q-16.500 9-33 0z" fill="#d9582b"/><path d="M39 51l6-1.500 2 11.500-6 1z" fill="#c04a20"/><path d="M42 58l5-1M22 48.500l-1.200 4M29 50.500l-.5 4M36 50.500l.500 4" stroke="#ffd9a8" stroke-width="1.600" stroke-linecap="round"/>',
      onluk: '<path d="M21 47.500h22q1 4.500-3 6.500-8 3-16 0-4-2-3-6.500z" fill="#f4f7fd"/><path d="M21 47.500L15 42M43 47.500l6-5.500" stroke="#f4f7fd" stroke-width="1.800" stroke-linecap="round"/><path d="M27.500 50.500h9v2.500q-4.500 1.500-9 0z" fill="#c9d6ee"/>',
      kravat: '<path d="M29.500 48.500h5l-1 3h-3z" fill="#8c2438"/><path d="M30.500 51.500h3l2 8-3.500 3-3.500-3z" fill="#b3384c"/><path d="M30.200 55l3.800-2M30 58.500l5-2.700" stroke="#f0b8c2" stroke-width="1"/>',
      yelek: '<path d="M14.200 42q2 10.500 14.800 12.800L32 52l3 2.800Q47.800 52.500 49.800 42q-5 5.500-10.800 6.500l-7 3-7-3q-5.800-1-10.800-6.500z" fill="#4a3c2e"/><path d="M25 48.500l7 3 7-3" fill="none" stroke="#c8a467" stroke-width="1.200"/><circle cx="32" cy="53.600" r=".9" fill="#ffcf4d"/>',
      zincir: '<path d="M18.500 46q2 9.500 13.500 10 11.500-.5 13.500-10" fill="none" stroke="#c8901a" stroke-width="3.400" stroke-dasharray="2.600 1.200"/><path d="M18.500 46q2 9.500 13.500 10 11.500-.5 13.500-10" fill="none" stroke="#ffcf4d" stroke-width="2" stroke-dasharray="2.600 1.200"/><circle cx="32" cy="57.500" r="4" fill="#ffcf4d" stroke="#c8901a" stroke-width="1"/><path d="M33.600 55.900a2.200 2.200 0 1 0 0 3.200" fill="none" stroke="#8a5c08" stroke-width="1.200"/>',
      forma: '<path d="M14.200 42q2 10.500 14.800 12.800l3 .4 3-.4Q47.800 52.500 49.800 42q-5 5.500-10.800 6.500l-7 1-7-1q-5.800-1-10.800-6.500z" fill="#c8323f"/><path d="M25 48.500l7 3.500 7-3.500" fill="none" stroke="#fff" stroke-width="1.600"/><path d="M20 47.200l1.600 5.600M44 47.200l-1.600 5.600" stroke="#ffcf4d" stroke-width="2"/><path d="M28.500 53.300l1.500-1v6.200M33.500 54q0-1.700 1.700-1.700T37 54v2.800q0 1.700-1.800 1.700t-1.700-1.700z" fill="none" stroke="#14213f" stroke-width="3"/><path d="M28.500 53.300l1.500-1v6.200M33.500 54q0-1.700 1.700-1.700T37 54v2.800q0 1.700-1.800 1.700t-1.700-1.700z" fill="none" stroke="#fff" stroke-width="1.500"/>',
      smokin: '<path d="M14.200 42q2 10.500 14.800 12.800L32 57l3-2.200Q47.800 52.500 49.800 42q-5 5.500-10.800 6.500l-7 1-7-1q-5.800-1-10.800-6.500z" fill="#10162a"/><path d="M26.500 48.700L32 57l5.500-8.300q-5.500 1-11 0z" fill="#fff"/><path d="M32 51l-5-2.700v5.400zM32 51l5-2.700v5.400z" fill="#b3384c"/><path d="M25 48.500l4.500 6M39 48.500l-4.500 6" stroke="#4b5678" stroke-width="1.300"/><circle cx="43" cy="49.500" r="1.700" fill="#e5483c"/>',
      pelerin: '<path d="M17 45Q6 54 8 63q6-3 9 0 3-2.500 6 0l1-14zM47 45q11 9 9 18-6-3-9 0-3-2.500-6 0l-1-14z" fill="#d6293f"/><path d="M12 55q2-4 6-7M52 55q-2-4-6-7" stroke="#8c1426" stroke-width="1.300" fill="none"/><path d="M17 45.500q15 8 30 0" fill="none" stroke="#ff5a6e" stroke-width="3.400" stroke-linecap="round"/><path d="M32 47l5 3.500-5 7-5-7z" fill="#ffcf4d" stroke="#a87508" stroke-width="1" stroke-linejoin="round"/><path d="M33 49.500l-2.300 2.700H33L31.500 55" fill="none" stroke="#d6293f" stroke-width="1.200"/>',
      hawaii: '<path d="M14.200 42q2 10.500 14.800 12.800L32 57l3-2.200Q47.800 52.500 49.800 42q-5 5.500-10.800 6.500l-7 1-7-1q-5.800-1-10.800-6.500z" fill="#12a5a0"/><g fill="#ff7fab"><circle cx="21" cy="48.500" r="1.500"/><circle cx="23.400" cy="50" r="1.500"/><circle cx="21" cy="51.200" r="1.500"/><circle cx="42" cy="48.500" r="1.500"/><circle cx="44" cy="50" r="1.500"/><circle cx="41.500" cy="51.200" r="1.500"/></g><circle cx="21.900" cy="49.900" r=".9" fill="#ffe14d"/><circle cx="42.600" cy="49.900" r=".9" fill="#ffe14d"/><path d="M25 48.500l4.500 5L32 50l2.500 3.500 4.500-5" fill="none" stroke="#fff" stroke-width="1.700" stroke-linejoin="round"/>',
      cepken: '<path d="M14.200 42q2 10.500 13.800 12.800L30 50l-5-1.500q-5.800-1-10.800-6.500zM49.800 42q-2 10.500-13.800 12.800L34 50l5-1.500q5.800-1 10.800-6.500z" fill="#8c1f3a"/><path d="M16.500 45.500q3 6.500 11 8.300M47.500 45.500q-3 6.500-11 8.300" fill="none" stroke="#ffcf4d" stroke-width="1.300" stroke-dasharray="2 1"/><path d="M21 48.500q2-1 3 .7t-1.500 2M43 48.500q-2-1-3 .7t1.500 2" fill="none" stroke="#ffcf4d" stroke-width="1.100"/><path d="M27 56q5 2.500 10 0l.5 3.500q-5.500 2.500-11 0z" fill="#ffcf4d" stroke="#a87508" stroke-width=".8"/>',
      hirka: '<path d="M14.200 42q2 10.500 14.800 12.800L32 57l3-2.200Q47.800 52.500 49.800 42q-5 5.500-10.800 6.500l-7 1-7-1q-5.800-1-10.800-6.500z" fill="#d98a4a"/><path d="M18 47l4 3 4-1.500M46 47l-4 3-4-1.500M23 52.500l3.500-1.500M41 52.500L37.500 51" fill="none" stroke="#ffe3bd" stroke-width="1.300" stroke-linejoin="round"/><path d="M32 49.500V57" stroke="#8a4f22" stroke-width="1.400"/><g fill="#ffe3bd"><circle cx="33.800" cy="51.500" r=".9"/><circle cx="33.800" cy="54.300" r=".9"/></g>',
      deri: '<path d="M14.200 42q2 10.500 14.800 12.800L32 57l3-2.200Q47.800 52.500 49.800 42q-5 5.500-10.800 6.500l-7 1-7-1q-5.800-1-10.800-6.500z" fill="#2a2320"/><path d="M25 48.500l4.500 6L32 50l2.500 4.500 4.500-6" fill="#443833" stroke="#0f0c0b" stroke-width="1" stroke-linejoin="round"/><path d="M33.500 51.500l1 4" stroke="#cfd9ea" stroke-width="1.100" stroke-dasharray="1 .7"/><path d="M19 48.500l4 2M45 48.500l-4 2" stroke="#cfd9ea" stroke-width="1.100" stroke-linecap="round"/>',
      kimono: '<path d="M14.200 42q2 10.500 14.800 12.800L32 57l3-2.200Q47.800 52.500 49.800 42q-5 5.500-10.800 6.500l-7 1-7-1q-5.800-1-10.800-6.500z" fill="#c8324a"/><path d="M24 48l9.500 8M40 48l-7 6" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/><path d="M24.500 53.300Q32 57 39.500 53.300l.4 3.700q-8 3.500-15.800 0z" fill="#1f2a5a" stroke="#ffcf4d" stroke-width=".7"/><g fill="#ffd3e2"><circle cx="19.500" cy="48.500" r="1.400"/><circle cx="44.500" cy="48.500" r="1.400"/><circle cx="22.500" cy="51.500" r="1"/></g>',
      astronot: '<path d="M14.200 42q2 10.500 14.800 12.800L32 57l3-2.200Q47.800 52.500 49.800 42q-5 5.500-10.800 6.500l-7 1-7-1q-5.800-1-10.800-6.500z" fill="#eef3fc"/><path d="M17 45.500q15 8 30 0" fill="none" stroke="#9fb0cc" stroke-width="3" stroke-linecap="round"/><rect x="27" y="50" width="10" height="5.500" rx="1.300" fill="#2c3a63"/><circle cx="29.500" cy="52.700" r="1.100" fill="#ff5a66"/><circle cx="32.300" cy="52.700" r="1.100" fill="#ffd23f"/><circle cx="35" cy="52.700" r="1.100" fill="#6dffc4"/><path d="M19 49.500l4 1.500" stroke="#5f8ff5" stroke-width="1.800" stroke-linecap="round"/><path d="M45 49.500L41 51" stroke="#e5483c" stroke-width="1.800" stroke-linecap="round"/>',
      kral: '<path d="M14 43q18 12 36 0l3 6q-21 14-42 0z" fill="#fffaf0" stroke="#cdbf9f" stroke-width="1"/><path d="M12 49.500Q9 58 12 63q4-3 7-1l2-8zM52 49.500q3 8.500 0 13.500-4-3-7-1l-2-8z" fill="#a81f3c"/><g fill="#2b2230"><path d="M19 48l1 2.500 1-2.500zM26 50.500l1 2.500 1-2.500zM37 50.500l1 2.500 1-2.500zM44 48l1 2.500 1-2.500z"/></g><circle cx="32" cy="54.500" r="3" fill="#ffcf4d" stroke="#a87508" stroke-width="1"/><circle cx="32" cy="54.500" r="1.300" fill="#3ea8ff"/>',
      madalya: '<path d="M23 47l7.500 8M41 47l-7.500 8" stroke="#c8323f" stroke-width="4"/><path d="M24.500 46.500l7 8M39.500 46.500l-7 8" stroke="#fff" stroke-width="1.200"/><circle cx="32" cy="57" r="5.500" fill="#ffcf4d" stroke="#c8901a" stroke-width="1.200"/><path d="M32 53.600l1.100 2.200 2.400.3-1.800 1.700.5 2.400-2.200-1.200-2.200 1.200.5-2.400-1.800-1.700 2.400-.3z" fill="#fff3c4"/>',
      kartlik: '<path d="M21 46.500l10 6M43 46.500l-10 6" stroke="#5f8ff5" stroke-width="2.200"/><rect x="25" y="52" width="14" height="10" rx="1.800" fill="#f4f7fd" stroke="#14213f" stroke-width="1"/><path d="M25 54h14" stroke="#e5483c" stroke-width="2.600"/><circle cx="29" cy="58.300" r="1.700" fill="#5f8ff5"/><path d="M32.500 57.500h4.500M32.500 59.700h3" stroke="#8fa3cd" stroke-width="1" stroke-linecap="round"/>',
      zirh: '<path d="M14.200 42q2 10.500 14.800 12.800L32 58l3-3.200Q47.800 52.500 49.800 42q-5 5.500-10.800 6.500l-7 1-7-1q-5.800-1-10.800-6.500z" fill="#e7b93c" stroke="#8a5c08" stroke-width="1"/><path d="M32 49.500V58M20 47.500q3 5 9 6.500M44 47.500q-3 5-9 6.500" fill="none" stroke="#8a5c08" stroke-width="1.100"/><path d="M32 50l2.500 2.500L32 55l-2.500-2.500z" fill="#5f8ff5" stroke="#fff3c4" stroke-width=".8"/><circle cx="18" cy="46" r="1" fill="#fff3c4"/><circle cx="46" cy="46" r="1" fill="#fff3c4"/>',
    },
  };
  // Cay bardaklari 24'luk: para simgesi ve Chat Coliez'in elindeki
  const TEA = '#d9582b', RIM = '#dbe8ff';
  const KAP = {
    ince: `<path d="M8 3h8c-.3 3-1.500 4.500-1.500 7s2.500 4 2.500 7.500c0 1-1 1.500-2 1.500H9c-1 0-2-.5-2-1.500C7 14 9.500 12.500 9.500 10S8.300 6 8 3z" fill="${TEA}" stroke="${RIM}" stroke-width="1.300"/><ellipse cx="12" cy="21" rx="7" ry="1.600" fill="${RIM}"/>`,
    yaldiz: `<path d="M8 3h8c-.3 3-1.500 4.500-1.500 7s2.500 4 2.500 7.500c0 1-1 1.500-2 1.500H9c-1 0-2-.5-2-1.500C7 14 9.500 12.500 9.500 10S8.300 6 8 3z" fill="${TEA}" stroke="#ffcf4d" stroke-width="1.300"/><path d="M7.800 3.200h8.400M9.500 10h5" stroke="#ffcf4d" stroke-width="2" stroke-linecap="round"/><ellipse cx="12" cy="21" rx="7" ry="1.600" fill="#ffcf4d"/>`,
    kupa: '<path d="M17 8.500h1.500a3.200 3.200 0 0 1 0 6.500H17" fill="none" stroke="#5f8ff5" stroke-width="2"/><path d="M5 5h12v12q0 3-3 3H8q-3 0-3-3z" fill="#5f8ff5"/><path d="M5 5h12v2.200H5z" fill="#d9582b"/><path d="M9.500 10.500l4 2.500-4 2.500z" fill="#fff"/>',
    fincan: '<path d="M17 9h1.600a2.600 2.600 0 0 1 0 5.200H16" fill="none" stroke="#fff" stroke-width="1.600"/><path d="M5 7h12.500c0 6-2 10-6.250 10S5 13 5 7z" fill="#fff"/><path d="M5.200 8.500h12" stroke="#d9582b" stroke-width="1.800"/><path d="M8 12.500q1.500-1.500 3 0t3 0" fill="none" stroke="#3b6fc4" stroke-width="1.200"/><ellipse cx="11.500" cy="19.500" rx="8.500" ry="1.800" fill="#dbe8ff"/>',
    termos: '<rect x="8.500" y="1.500" width="7" height="4.500" rx="1.200" fill="#cfd9ea"/><rect x="7" y="6" width="10" height="16.500" rx="2.500" fill="#1f8a66"/><path d="M7 10h10M7 18.500h10" stroke="#0f5a42" stroke-width="1.500"/><path d="M9.300 11.500v5.500" stroke="#7fe0bd" stroke-width="1.400" stroke-linecap="round"/>',
    demlik: '<path d="M18 11.500h1.500q2.500 0 2.500 2.700T19 17" fill="none" stroke="#cfd9ea" stroke-width="1.800"/><path d="M6 13L2 9.500" stroke="#cfd9ea" stroke-width="2.600" stroke-linecap="round"/><path d="M6 11h12l1.500 9.500q-7.500 2-15 0z" fill="#cfd9ea"/><path d="M7.500 4.500h9L18 11H6z" fill="#eef3ff"/><circle cx="12" cy="3" r="1.500" fill="#d9582b"/><path d="M8 14v5" stroke="#fff" stroke-width="1.400" stroke-linecap="round"/>',
  };
  Object.assign(KAP, {
    limon: `<path d="M8 3h8c-.3 3-1.500 4.500-1.500 7s2.500 4 2.500 7.500c0 1-1 1.500-2 1.500H9c-1 0-2-.5-2-1.500C7 14 9.500 12.500 9.500 10S8.300 6 8 3z" fill="#e8882e" stroke="${RIM}" stroke-width="1.300"/><ellipse cx="12" cy="21" rx="7" ry="1.600" fill="${RIM}"/><circle cx="16.500" cy="4.500" r="3.700" fill="#ffe14d" stroke="#e0a800" stroke-width="1"/><path d="M16.500 1.500v6M13.900 3l5.200 3M19.100 3l-5.200 3" stroke="#fff6c4" stroke-width=".9"/>`,
    cezve: '<path d="M16 8.500L23 3" stroke="#7a4824" stroke-width="2.600" stroke-linecap="round"/><path d="M6 8h10.500l-1 2.500q3 3 2 8-.5 2.500-3 2.500h-7Q5 21 4.500 18.500q-1-5 2.200-8z" fill="#c9713a"/><path d="M5 7.500h12.500" stroke="#f0a86c" stroke-width="1.800" stroke-linecap="round"/><path d="M7.500 13q-1 3 0 5.500" stroke="#f3c39a" stroke-width="1.400" fill="none" stroke-linecap="round"/>',
    ayran: '<path d="M6 7h12l-1.500 13.500q-4.500 1.500-9 0z" fill="#c9713a"/><path d="M6.500 11h11M7 15.500h10" stroke="#8f4a20" stroke-width="1.100"/><path d="M5.500 7.500q-.5-3 2.500-3 .8-2.500 3.500-2 2.500-1.500 4 1 3.500 0 3 4-6.500 2.500-13 0z" fill="#fff"/><circle cx="9.500" cy="5.500" r=".8" fill="#d5deef"/><circle cx="14" cy="5" r="1" fill="#d5deef"/>',
    salep: '<path d="M17 9h1.600a2.800 2.800 0 0 1 0 5.600H16.500" fill="none" stroke="#c9713a" stroke-width="1.700"/><path d="M5 6h12.500l-1 12.500q-5 2.500-10.500 0z" fill="#e8935a"/><path d="M5.300 9.500h12M6 15.500h10.800" stroke="#a8532a" stroke-width="1"/><ellipse cx="11.250" cy="6" rx="6.250" ry="2" fill="#fffaf0"/><g fill="#a8532a"><circle cx="9" cy="5.700" r=".6"/><circle cx="11.500" cy="6.500" r=".6"/><circle cx="13.500" cy="5.500" r=".6"/></g><path d="M14.500 6L18.500-.5" stroke="#8a4b2a" stroke-width="1.700" stroke-linecap="round"/>',
    serbet: '<path d="M6 4h12l-1.500 14.500q-4.500 2-9 0z" fill="#c8204a" stroke="#ffd3df" stroke-width="1.200"/><path d="M6.300 7h11.400" stroke="#ff8fae" stroke-width="1.400"/><path d="M8 10.500l3-1.500 2 2.500-3 1.500z" fill="#fff" fill-opacity=".5"/><circle cx="16.500" cy="3.800" r="2.300" fill="#e5304f" stroke="#7a1026" stroke-width=".7"/><path d="M16.500 1.800Q17 0 19.500-.3" fill="none" stroke="#5fae4e" stroke-width="1.100"/><path d="M9.500 8L7.500-.5" stroke="#6de3ff" stroke-width="1.600" stroke-linecap="round"/><ellipse cx="12" cy="21.300" rx="6.500" ry="1.400" fill="#ffd3df"/>',
    semaver: '<path d="M9.500 1h5l.7 3H8.800z" fill="#c8901a"/><path d="M6 5h12q2.500 5-1.500 11h-9Q3.500 10 6 5z" fill="#ffcf4d" stroke="#a87508" stroke-width=".9"/><path d="M5.500 8H3v4h2.500M18.500 8H21v4h-2.500" fill="none" stroke="#a87508" stroke-width="1.400"/><path d="M7 8.500h10" stroke="#fff3c4" stroke-width="1.200"/><path d="M12 13v3.500" stroke="#7a5206" stroke-width="2"/><path d="M10.500 13h3" stroke="#d9582b" stroke-width="1.500" stroke-linecap="round"/><path d="M9 16h6l2.500 5.500h-11z" fill="#c8901a"/><path d="M5.500 22h13" stroke="#a87508" stroke-width="1.800" stroke-linecap="round"/>',
    kahve: '<ellipse cx="11" cy="20.500" rx="9" ry="1.800" fill="#fff" stroke="#c9a24a" stroke-width=".7"/><path d="M16.500 10h1.300a2.300 2.300 0 0 1 0 4.600H16" fill="none" stroke="#1f7fa8" stroke-width="1.500"/><path d="M5 8h12q0 11-6 11T5 8z" fill="#fff"/><path d="M5.600 11.500q5.400 2 10.800 0l-.6 3q-4.800 1.500-9.600 0z" fill="#1f7fa8"/><ellipse cx="11" cy="8" rx="6" ry="1.700" fill="#6b3f22"/><circle cx="9.500" cy="7.800" r=".7" fill="#c99a6a"/><circle cx="12.500" cy="8.200" r=".9" fill="#c99a6a"/>',
    limonata: '<path d="M14 7L18 0" stroke="#ff5a77" stroke-width="1.600" stroke-linecap="round"/><path d="M5.500 5h13l-1.500 16q-5 1.800-10 0z" fill="#ffe14d" fill-opacity=".9" stroke="#fff8c9" stroke-width="1.100"/><path d="M8 9.500h3.500V13H8zM12.500 13H16v3.500h-3.500z" fill="#fffbe0" opacity=".8"/><circle cx="6" cy="5.500" r="3.600" fill="#ffd21f" stroke="#fff8c9" stroke-width="1"/><path d="M6 2.800v5.400M3.300 5.500h5.400" stroke="#fff8c9" stroke-width=".7"/><path d="M14 18q3-1 2.500-4" fill="none" stroke="#3ec98a" stroke-width="1.300"/>',
    boza: '<path d="M5.500 5h13l-2 15.500q-4.500 1.700-9 0z" fill="#f0d9a0" stroke="#fff6dc" stroke-width="1.100"/><path d="M5.800 7.500h12.400" stroke="#a8602a" stroke-width="2.200"/><g fill="#d99a3a" stroke="#8f5520" stroke-width=".5"><circle cx="9" cy="5" r="1.700"/><circle cx="12.500" cy="4.200" r="1.800"/><circle cx="15.500" cy="5.200" r="1.600"/></g><path d="M8.500 11l.7 7" stroke="#fff" stroke-width="1.200" stroke-linecap="round" opacity=".7"/>',
    hindistan: '<path d="M13 9L17 0" stroke="#ff7fab" stroke-width="1.700" stroke-linecap="round"/><path d="M3 9h18q0 12-9 12T3 9z" fill="#7a4a28"/><path d="M6 13l1.500 3M11 14v4M16.500 13l-1 3" stroke="#a87040" stroke-width="1" stroke-linecap="round"/><ellipse cx="12" cy="9" rx="9" ry="2.800" fill="#fffaf0"/><ellipse cx="12" cy="9.200" rx="6" ry="1.500" fill="#d9f0ea"/><path d="M4 8q-1-5 4-6 1 4-4 6z" fill="#3ec98a"/><circle cx="7.500" cy="5" r="1.600" fill="#ffd23f"/>',
    iksir: '<path d="M9.500 2h5v5.500l4.500 8q1.500 5-3.500 6h-7Q3.500 20.500 5 15.500l4.500-8z" fill="#2a1760" stroke="#c9b8ff" stroke-width="1.200" stroke-linejoin="round"/><path d="M6.600 14h10.800q2.600 5.800-2 6.200H8.600Q4 19.800 6.600 14z" fill="#a83fff"/><path d="M8.700 1h6.600v2H8.700z" fill="#a8703a"/><g fill="#8dffd6"><circle cx="10" cy="17" r="1.200"/><circle cx="13.500" cy="16" r=".9"/><circle cx="12.500" cy="18.700" r=".8"/></g><path d="M10.500 5v3.500" stroke="#fff" stroke-width="1" stroke-linecap="round"/>',
    odul: '<path d="M7 3h10v6a5 5 0 0 1-10 0z" fill="#ffcf4d" stroke="#c8901a" stroke-width="1"/><path d="M7 5H3.500q0 5 4.500 5.500M17 5h3.500q0 5-4.500 5.500" fill="none" stroke="#ffcf4d" stroke-width="1.700"/><path d="M11 14h2v4h-2zM8 18h8v3H8z" fill="#c8901a"/><path d="M7.800 4.500h8.400" stroke="#d9582b" stroke-width="2"/>',
    rolik: '<path d="M17 9h1.500a3 3 0 0 1 0 6H17" fill="none" stroke="#8fa3cd" stroke-width="1.800"/><circle cx="11" cy="12.500" r="8.500" fill="#2c3a63" stroke="#dfe9ff" stroke-width="1.200"/><g fill="#d9582b"><circle cx="11" cy="8" r="2.100"/><circle cx="15.300" cy="11.200" r="2.100"/><circle cx="13.700" cy="16.300" r="2.100"/><circle cx="8.300" cy="16.300" r="2.100"/><circle cx="6.700" cy="11.200" r="2.100"/></g><circle cx="11" cy="12.500" r="1.300" fill="#dfe9ff"/>',
    sonsuz: '<ellipse cx="12" cy="21" rx="8" ry="1.800" fill="#b46bff" opacity=".7"/><path d="M8 3h8c-.3 3-1.500 4.500-1.500 7s2.500 4 2.500 7.500c0 1-1 1.500-2 1.500H9c-1 0-2-.5-2-1.500C7 14 9.500 12.500 9.500 10S8.300 6 8 3z" fill="#2a1a66" stroke="#6dffc4" stroke-width="1.300"/><path d="M12 15q-3-3-3.700-.3Q9 17.500 12 15q3-2.500 3.700-.3Q15 17.500 12 15z" fill="none" stroke="#ffd23f" stroke-width="1.200"/><circle cx="11" cy="6.500" r=".7" fill="#fff"/><circle cx="13" cy="9" r=".6" fill="#fff"/>',
  });
  // Kazanma kutlamasi: dusen (ya da patlayan) parcalar. [cizimler, patlar mi]
  const drop = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  const paper = (c) => drop(`<rect x="6" y="3" width="9" height="16" rx="1.500" fill="${c}"/>`), star = (c) => drop(`<path d="M12 2l2.900 6.500 7.100.7-5.400 4.700 1.600 7L12 17.200 5.800 20.900l1.600-7L2 9.200l7.100-.7z" fill="${c}"/>`), dot = (c) => drop(`<circle cx="12" cy="12" r="6" fill="${c}"/>`);
  const KUTLA = {
    konfeti: [['#5f8ff5', '#ffcf4d', '#e5483c', '#5fc36b'].map(paper)],
    cay: [[drop(KAP.ince)]],
    yildiz: [['#ffcf4d', '#fff3b8'].map(star)],
    kart: [[drop('<rect x="4" y="1" width="16" height="22" rx="2.500" fill="#fff" stroke="#c4cfe4"/><path d="M12 17C7 13.500 6 11.500 7 9.500c1-1.800 4-1.800 5 .5 1-2.300 4-2.300 5-.5 1 2 0 4-5 7.500z" fill="#d3263f"/>'), drop('<rect x="4" y="1" width="16" height="22" rx="2.500" fill="#fff" stroke="#c4cfe4"/><path d="M12 6c4 4 5.500 5.500 5 8-.6 2-3.200 2-4.300.6L13.500 18h-3l.8-3.400C10.200 16 7.600 16 7 14c-.5-2.500 1-4 5-8z" fill="#18213a"/>')]],
    zar: [[drop('<rect x="3" y="3" width="18" height="18" rx="4" fill="#fff" stroke="#c4cfe4"/><g fill="#1a2c52"><circle cx="8" cy="8" r="1.900"/><circle cx="16" cy="8" r="1.900"/><circle cx="12" cy="12" r="1.900"/><circle cx="8" cy="16" r="1.900"/><circle cx="16" cy="16" r="1.900"/></g>')]],
    gul: [['#e0455a', '#ff8fa8', '#b3203c'].map((c) => drop(`<path d="M12 3c6 2 8 8 5 13-2 4-7 5-10 2C3 14 5 6 12 3z" fill="${c}"/>`))],
    kar: [[drop('<path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M9 4l3 3 3-3M9 20l3-3 3 3" fill="none" stroke="#e6f8ff" stroke-width="1.800" stroke-linecap="round"/>')]],
    altin: [[drop('<circle cx="12" cy="12" r="9.500" fill="#ffcf4d" stroke="#c8901a" stroke-width="1.500"/><circle cx="12" cy="12" r="6" fill="none" stroke="#c8901a"/>')]],
    doner: [[drop('<path d="M5 10q0-5 7-5t7 5z" fill="#8a4b2a"/><path d="M7 8.500q2-3 4-1t4-1 3 2" fill="none" stroke="#5fc36b" stroke-width="1.800" stroke-linecap="round"/><path d="M4 10h16l-3 10q-5 2-10 0z" fill="#f0d3a0"/>')]],
    kalp: [['#ff5a77', '#ff9cb4', '#c8204a'].map((c) => drop(`<path d="M12 21C3 14.500 1.500 10.500 3 7c1.700-3.700 7-3.700 9 1 2-4.700 7.300-4.700 9-1 1.500 3.500 0 7.500-9 14z" fill="${c}"/>`))],
    simit: [[drop('<circle cx="12" cy="12" r="7.500" fill="none" stroke="#c9813a" stroke-width="5.500"/><circle cx="12" cy="12" r="7.500" fill="none" stroke="#e8b06a" stroke-width="2" stroke-dasharray="4 2.500"/><g fill="#fff0cf"><circle cx="12" cy="3.500" r=".9"/><circle cx="19.500" cy="9" r=".9"/><circle cx="17" cy="18" r=".9"/><circle cx="7" cy="18" r=".9"/><circle cx="4.500" cy="9" r=".9"/></g>')]],
    pati: [['#f0a04b', '#fff', '#9a8b78'].map((c) => drop(`<g fill="${c}"><ellipse cx="12" cy="16" rx="5.500" ry="4.600"/><ellipse cx="4.500" cy="11" rx="2.200" ry="2.900"/><ellipse cx="9" cy="6" rx="2.200" ry="3"/><ellipse cx="15" cy="6" rx="2.200" ry="3"/><ellipse cx="19.500" cy="11" rx="2.200" ry="2.900"/></g>`))],
    yaprak: [['#e0772b', '#c8402a', '#f0b43a'].map((c) => drop(`<path d="M12 2q8 5 7 12-2 5-7 6-5-1-7-6-1-7 7-12z" fill="${c}"/><path d="M12 5v17M12 11l4-3M12 14l-4-3" stroke="#7a3a12" stroke-width="1.200" fill="none"/>`))],
    balon: [['#ff5a77', '#4c8bf5', '#ffcf4d', '#5fc36b'].map((c) => drop(`<path d="M12 17q-2 3 1 6" fill="none" stroke="#dfe9ff" stroke-width="1"/><ellipse cx="12" cy="9" rx="6.500" ry="8" fill="${c}"/><path d="M10.500 17h3l-1.500-2z" fill="${c}"/><ellipse cx="9.700" cy="6" rx="1.500" ry="2.400" fill="#fff" opacity=".6"/>`))],
    baklava: [[drop('<path d="M12 3l10 9-10 9L2 12z" fill="#d98a2b" stroke="#8f5520" stroke-width="1.200" stroke-linejoin="round"/><path d="M12 6.500l6 5.500-6 5.500L6 12z" fill="#f2bd5a"/><circle cx="12" cy="12" r="2.600" fill="#6fae3e"/>')]],
    nota: [['#8fb4ff', '#ff9cc8', '#6dffc4'].map((c) => drop(`<path d="M9 18V5l10-2v13" fill="none" stroke="${c}" stroke-width="2"/><path d="M9 5l10-2v3.500L9 8.500z" fill="${c}"/><ellipse cx="6.500" cy="18" rx="3" ry="2.300" fill="${c}"/><ellipse cx="16.500" cy="16" rx="3" ry="2.300" fill="${c}"/>`))],
    tac: [['#ffcf4d', '#ffe89a'].map((c) => drop(`<path d="M4 19L2 7l6 4 4-7 4 7 6-4-2 12z" fill="${c}" stroke="#a87508" stroke-width="1.200" stroke-linejoin="round"/><circle cx="12" cy="15" r="1.700" fill="#e5483c"/><circle cx="7.500" cy="15.500" r="1.100" fill="#4c8bf5"/><circle cx="16.500" cy="15.500" r="1.100" fill="#4c8bf5"/>`)), true],
    havai: [['#ff5c7c', '#ffd23f', '#6dffc4', '#8fb4ff'].map(dot), true],
    film: [[drop('<path d="M2 9h20v12H2z" fill="#1b2136" stroke="#dfe9ff" stroke-width="1.200"/><path d="M2 8.500L20.500 3l1 3.500L3 11z" fill="#f4f7fd"/><path d="M6 7.500l2.500 2M11 6l2.500 2M16 4.500l2.500 2" stroke="#1b2136" stroke-width="2"/>')]],
    nova: [['#fff', '#c79bff', '#6dffc4', '#ffd23f'].map(star), true],
  };
  const FALL = 26, BURSTS = 3, PER = 14, PARTY_MS = 3600;
  let party = 0;
  // Mac kazanilinca (ya da dukkanda secilince) masanin ustunde oynar; dokunmayi engellemez
  function celebrate(box, id) {
    const [arts, burst] = KUTLA[id] || KUTLA.konfeti, x = el('div', 'dk-senlik' + (burst ? ' patlar' : '')), rnd = (a, b) => a + Math.random() * (b - a);
    box.querySelectorAll('.dk-senlik').forEach((n) => n.remove()); clearTimeout(party);
    x.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < (burst ? BURSTS * PER : FALL); i++) {
      const p = el('i'), g = Math.floor(i / PER), a = (i % PER) / PER * Math.PI * 2, far = rnd(70, 130);
      p.innerHTML = arts[i % arts.length];   // yalnizca yukaridaki sabit cizimler
      if (burst) { p.style.left = [28, 72, 50][g] + '%'; p.style.top = [30, 24, 44][g] + '%'; p.style.setProperty('--x', Math.cos(a) * far + 'px'); p.style.setProperty('--y', Math.sin(a) * far + 30 + 'px'); p.style.animationDelay = g * 0.45 + 's'; }
      else { p.style.left = (i + rnd(0, 0.9)) / FALL * 100 + '%'; p.style.setProperty('--x', rnd(-40, 40) + 'px'); p.style.setProperty('--d', rnd(-540, 540) + 'deg'); p.style.animationDelay = rnd(0, 1.1) + 's'; }
      x.appendChild(p);
    }
    box.appendChild(x); party = setTimeout(() => x.remove(), PARTY_MS);
  }
  const el = (tag, cls, text) => { const x = doc.createElement(tag); if (cls) x.className = cls; if (text !== undefined) x.textContent = text; return x; };
  const skin = (slot, id) => `sk-${slot}-${id}`;
  const glass = (id) => D.art('oy-cay', '0 0 24 24', C.mug(id, KAP[id]));

  const tiny = (id) => C.garment('sapka', id, GIYIM.sapka[id] || '');   // kedinin sapkasi Chat Coliez'inkinin kucugu
  // Chat Coliez'i giydirir: sayfadaki butun figurler ve simgeleri ayni anda degisir
  function dress(w) {
    for (const slot of Object.keys(GIYIM)) {
      const art = C.garment(slot, S.worn(w, slot), GIYIM[slot][S.worn(w, slot)] || '');
      doc.querySelectorAll('.g-' + slot).forEach((g) => { if (g.dataset.giy !== S.worn(w, slot)) { g.innerHTML = art; g.dataset.giy = S.worn(w, slot); } });   // yalnizca yukaridaki sabit cizimler
    }
    if (root.ACKEDI) root.ACKEDI.dress({ tuy: S.worn(w, 'tuy'), tasma: S.worn(w, 'tasma'), minder: S.worn(w, 'minder'), sapka: tiny(S.worn(w, 'kedisapka')) }, w.kedi);
    const kap = S.worn(w, 'bardak');
    D.tea = () => glass(kap);
    if (root.ACMASCOT && root.ACMASCOT.mug) root.ACMASCOT.mug(`<g transform="translate(36 38) scale(.88)">${C.mug(kap, KAP[kap])}</g>`);
  }
  // Masanin gorunusu: kutuya raf basina bir sinif
  function skins(box, w) {
    Array.from(box.classList).filter((c) => /^sk-/.test(c)).forEach((c) => box.classList.remove(c));
    ['masa', 'kart', 'tas', 'zar', 'cerceve'].forEach((slot) => box.classList.add(skin(slot, S.worn(w, slot))));
  }
  // Unvan, icinden isik akan yaziyla; unvan yoksa null
  function titleEl(w, en) { const id = S.worn(w, 'unvan'); return id === 'yok' ? null : el('span', `un un-${id}`, S.item('unvan', id).name[en ? 1 : 0]); }
  const framed = (face, w) => C.wrap(face, S.worn(w, 'cerceve'));
  // Ekranda gorunmeyen ornekler durur: 48 urun birden cizilip bilgisayari yormasin
  const eye = typeof root.IntersectionObserver === 'function' ? new root.IntersectionObserver((l) => l.forEach((e) => e.target.classList.toggle('canli', e.isIntersecting)), { rootMargin: '40px' }) : null;
  const watch = (x) => { if (eye) eye.observe(x); else x.classList.add('canli'); return x; };
  const forget = () => { if (eye) eye.disconnect(); };
  // Suslerin hizi: tarayici saniyede 60 kez cizer, bu bos yere islemci harcar. Sonsuz donen susler burada, saniyede FPS kez ilerletilir;
  // kurgu isi surerken daha da az. Tek seferlik hareketler (kart dagitma, zar atma) aynen akar.
  const FPS = 24, FPS_BUSY = 8;
  let clock = 0, beat = 0;
  function pace(box, busy) {
    clearTimeout(clock);
    if (!box || typeof doc.getAnimations !== 'function') return;
    beat = 0;
    const tick = () => {
      if (!box.isConnected) return;
      const now = Date.now(), step = beat ? Math.min(400, now - beat) : 0; beat = now;
      if (!doc.hidden) for (const a of doc.getAnimations()) {
        const e = a.effect, t = e && e.target;
        if (!t || !box.contains(t) || e.getTiming().iterations !== Infinity) continue;
        const shelf = t.closest('.dk-ornek');
        if (a.playState === 'running') a.pause();
        if (shelf && !shelf.classList.contains('canli')) continue;
        a.currentTime = (a.currentTime || 0) + step;
      }
      clock = setTimeout(tick, 1000 / (busy() || !doc.hasFocus() ? FPS_BUSY : FPS));   // Premiere'de calisilirken de az
    };
    tick();
  }
  const still = () => clearTimeout(clock);
  // Oyuncu karti: resim + cerceve, ad, unvan, iki level, dort sayi
  function card(w, c) {
    const total = (o) => Object.keys(o).reduce((n, k) => n + (o[k].win || 0), 0), best = Math.max(0, ...Object.keys(w.best).map((k) => w.best[k])), n = S.count(w), un = titleEl(w, c.en), x = c.row(`ok-kart ${skin('cerceve', S.worn(w, 'cerceve'))}`, el('i', 'ok-isik'), framed(D.face('you'), w), el('b', 'ok-ad', c.name || c.t('you')));
    const u = el('span', 'ok-unvan' + (un ? '' : ' bos'), un ? undefined : c.t('noTitle')); if (un) u.append(un);
    const lv = c.row('ok-lv', ...KINDS.map((k) => { const b = c.btn('', undefined, c.levels, 'lv' + k); b.append(meter(w, k, c)); return b; }));
    const say = (v, k) => { const s = el('span'); s.append(el('b', '', v), el('small', '', c.t(k))); return s; };
    x.append(u, lv, c.row('ok-sayi', say(c.num(total(w.stat)), 'ok_win'), say(c.num(best), 'ok_run'), say(`${w.got.length}/${c.badges}`, 'ok_badge'), say(`${n.n}/${n.all}`, 'ok_coll')));
    return x;
  }
  const title = (w, en) => { const id = S.worn(w, 'unvan'); return id === 'yok' ? '' : S.item('unvan', id).name[en ? 1 : 0]; };

  function doll(slot, id) {   // yalnizca bu urunu giymis kucuk figur
    const s = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('class', 'dk-figur'); s.setAttribute('aria-hidden', 'true');
    Array.from(doc.getElementById('maskot').childNodes).forEach((n) => s.appendChild(n.cloneNode(true)));
    s.querySelectorAll('.mk-gy').forEach((g) => { g.innerHTML = g.classList.contains('g-' + slot) ? C.garment(slot, id, GIYIM[slot][id] || '') : ''; });
    return s;
  }
  // Ses takiminin simgesi: hoparlor + takima ozgu renkte ve yukseklikte cubuklar
  const SOUND = { klasik: '#8fb4ff', kadife: '#c07ac8', ahsap: '#d99a5a', mermer: '#dfe6f2', teneke: '#9fb0cc', plak: '#e5483c', cam: '#7fe3ff', atari: '#6dff8a', kutu: '#ff9ac2', can: '#ffcf4d', kurgu: '#5f8ff5', uzay: '#b46bff', bambu: '#8fc45a', su: '#38b5e0', robot: '#c4cfe4', davul: '#d9763a', kristal: '#c9f2ff', gramofon: '#c8a24a', kalimba: '#e0a060', salon: '#e6d3ff' };
  const wave = (id) => { const k = Object.keys(SOUND).indexOf(id) + 2; return `<path d="M5 18h7l9-8v28l-9-8H5z" fill="${SOUND[id]}"/>` + [0, 1, 2, 3].map((i) => { const h = 8 + ((k * (i + 3) * 7) % 24); return `<rect x="${26 + i * 5.200}" y="${24 - h / 2}" width="3.200" height="${h}" rx="1.600" fill="${SOUND[id]}"/>`; }).join(''); };
  const LOCK = '<path d="M7 10V8a5 5 0 0 1 10 0v2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="5" y="10" width="14" height="10" rx="2.500" fill="currentColor"/>';
  // Levelle acilan urunun alt yazisi: "Oyun leveli 25"
  const need = (x, c) => { const p = el('span', 'dk-kilit'); p.append(D.art('dk-kilitsimge', '0 0 24 24', LOCK), el('span', '', `${c.t(x.lock.kind === 'is' ? 'lv_is' : 'lv_oyun')}\u00a0${c.num(x.lock.level)}`)); return p; };
  function sample(slot, id, c) {
    const x = el('span', `dk-ornek dk-${slot} ${skin(slot, id)}`); x.setAttribute('aria-hidden', 'true');
    if (slot === 'kart') x.append(c.make.card('??'), c.make.card('??'));
    else if (slot === 'masa') x.append(el('i', 'dk-cuha'));
    else if (slot === 'tas') x.append(D.disc('b'), c.make.tile('r7'), D.disc('w'));
    else if (slot === 'zar') x.append(D.die(6), D.die(5));
    else if (slot === 'bardak') x.append(glass(id));
    else if (slot === 'unvan') { const name = id === 'yok' ? c.t('you') : S.item(slot, id).name[c.en ? 1 : 0], b = el('b', (id === 'yok' ? 'yok' : `un-kap un-${id}`) + (name.length > 16 ? ' uzun' : '')); b.append(id === 'yok' ? name : el('span', 'un', name)); x.append(b); }
    else if (slot === 'ses') x.append(D.art('dk-hoparlor', '0 0 48 48', wave(id)));
    else if (slot === 'kutlama') (KUTLA[id][0].concat(KUTLA[id][0], KUTLA[id][0]).slice(0, 3)).forEach((a) => { const p = el('i'); p.innerHTML = a; x.append(p); }), KUTLA[id][1] && x.classList.add('patlar');
    else if (slot === 'cerceve') x.append(C.wrap(D.face('you'), id));
    else if (S.BOLUM.kedi.indexOf(slot) >= 0) { if (root.ACKEDI) x.append(root.ACKEDI.sample({ [slot === 'kedisapka' ? 'sapka' : slot]: slot === 'kedisapka' ? tiny(id) : id })); }
    else x.append(doll(slot, id));
    return watch(x);
  }
  const FOOD = {
    mama: '<path d="M3 13h18l-2.500 7q-6.500 2-13 0z" fill="#5f8ff5"/><path d="M4 13q1-5 4-4 1-4 4-3t3.500 2.500Q19 8 20 13z" fill="#a8652a"/><g fill="#d9954e"><circle cx="8" cy="11" r="1.300"/><circle cx="12" cy="8.500" r="1.300"/><circle cx="15.500" cy="11" r="1.300"/></g><path d="M9.500 17.500q2.500 1.500 5 0" fill="none" stroke="#fff" stroke-width="1.400" stroke-linecap="round"/>',
    sut: '<path d="M7 9l2.500-3.500h5L17 9v12H7z" fill="#f4f7fd" stroke="#a9b8d6" stroke-width="1"/><path d="M9.500 2.500h5v3h-5z" fill="#5f8ff5"/><path d="M7 13h10v5H7z" fill="#5f8ff5"/><path d="M10 15.500q2 1.500 4 0" fill="none" stroke="#fff" stroke-width="1.300" stroke-linecap="round"/>',
    tavuk: '<path d="M14 13l5.500 5.500" stroke="#fff4dc" stroke-width="3" stroke-linecap="round"/><circle cx="20.500" cy="18" r="1.900" fill="#fff4dc"/><circle cx="18.500" cy="20.500" r="1.900" fill="#fff4dc"/><path d="M3.500 9Q3 3 9.500 3q6 0 7 6 .5 6-5 6.500Q4.500 15.500 3.500 9z" fill="#c9702f"/><path d="M6 8q.5-2.500 3-2.500" fill="none" stroke="#ffc98f" stroke-width="1.600" stroke-linecap="round"/>',
    balik: '<path d="M2.500 12Q8 4.500 15 9l6-4q-1.500 7 0 14l-6-4Q8 19.500 2.500 12z" fill="#8fc4e8" stroke="#4a86b5" stroke-width="1.200" stroke-linejoin="round"/><circle cx="7" cy="11" r="1.200" fill="#14213f"/><path d="M10.500 9q2 3 0 6M13.500 10q1.300 2 0 4" fill="none" stroke="#4a86b5" stroke-width="1.100"/>',
    simit: '<circle cx="12" cy="12" r="7" fill="none" stroke="#c9813a" stroke-width="5.500"/><circle cx="12" cy="12" r="7" fill="none" stroke="#e3a55a" stroke-width="2.200" stroke-dasharray="4 2.500"/><g fill="#fff0cf"><circle cx="12" cy="3.800" r=".8"/><circle cx="18.500" cy="7" r=".8"/><circle cx="19.500" cy="14" r=".8"/><circle cx="14.500" cy="19.500" r=".8"/><circle cx="7" cy="18.500" r=".8"/><circle cx="4" cy="12" r=".8"/><circle cx="6.500" cy="6" r=".8"/></g>',
    doner: '<path d="M5 10q0-5 7-5t7 5z" fill="#8a4b2a"/><path d="M7 8.500q2-3 4-1t4-1 3 2" fill="none" stroke="#5fc36b" stroke-width="1.800" stroke-linecap="round"/><path d="M4 10h16l-3 10q-5 2-10 0z" fill="#f0d3a0"/><path d="M7 13l10 0" stroke="#d9b277" stroke-width="1"/>',
    baklava: '<path d="M12 4l9 6-9 6-9-6z" fill="#f0b24a"/><path d="M3 10l9 6v5l-9-6z" fill="#c9813a"/><path d="M21 10l-9 6v5l9-6z" fill="#a8652a"/><path d="M3 12.500l9 6 9-6" fill="none" stroke="#ffe0a0" stroke-width="1"/><path d="M9.500 9.500l2.500-1.600 2.500 1.600L12 11.300z" fill="#5fae4e"/>',
  };
  const tag = (x, c) => (S.tier(x) > 1 ? [el('span', 'dk-kademe', c.t('tier' + S.tier(x)))] : []);
  // Leveller sayfasi: iki cubuk ve levelle acilan odullerin yolu
  const KINDS = ['oyun', 'is'];
  function meter(w, kind, c) {
    const i = root.ACSEVIYE.info(w.xp[kind]), x = el('span', 'lv-kutu'), bar = el('span', 'lv-cubuk'), fill = el('i');
    fill.style.width = Math.round(i.part * 100) + '%'; bar.append(fill);
    x.append(el('b', '', `${c.t('lv_' + kind)}\u00a0${c.num(i.level)}`), bar, el('small', '', i.need ? `${c.num(i.need - i.into)} ${c.t('lvLeft')}` : c.t('lvTop')));
    return x;
  }
  function levels(c) {
    forget();
    const w = c.purse, out = c.row('oy-basarim dk');
    out.append(el('p', 'oy-caynot', c.t('lvNote')), c.row('lv-ikili', ...KINDS.map((k) => c.row('lv-bas', meter(w, k, c), el('small', 'lv-not', `${c.t(k === 'is' ? 'lvIsNote' : 'lvOyunNote')} ${c.t('lvShare')}: +%${LV.share(w, k)}, ${c.t('lvWin')} +%${LV.share(w, k) * LV.WIN_TIMES}`)))));
    const cols = KINDS.map((k) => c.row('lv-yol', ...S.rewards(k).map((x) => {
      const have = S.owns(w, x.slot, x.id), r = c.btn(`dk-urun lv-odul k${S.tier(x)}` + (have ? ' var' : ' kilitli'), undefined, () => c.go(Object.keys(S.BOLUM).find((b) => S.BOLUM[b].indexOf(x.slot) >= 0)), 'lv' + x.slot + x.id);
      r.append(...tag(x, c), sample(x.slot, x.id, c), el('b', '', x.name[c.en ? 1 : 0]), have ? el('span', 'dk-durum', c.t('unlocked')) : need(x, c));
      return r;
    })));
    out.append(c.row('lv-ikili', ...cols));
    return out;
  }
  // Kedinin adi ve yaninda isim degistirme: dugmeye basinca yerine yazi kutusu gelir; Enter kaydeder, Esc vazgecer
  function catText(c) {
    const box = c.row('dk-kediyazi'), show = () => {
      box.textContent = '';
      const b = c.btn('dk-isim', c.t('catName'), edit, 'kediad');
      const n = el('b', '', root.ACKEDI.name()); n.setAttribute('data-ham', '');   // kisinin verdigi ad cevrilmez
      box.append(n, el('small', '', c.t('catNote')), b);
    };
    const edit = () => {
      const i = el('input'), save = () => c.set(Object.assign({}, c.purse, { kedi: root.ACOCUZDAN.petName(i.value) }), 'kediad');
      i.type = 'text'; i.maxLength = 16; i.value = c.purse.kedi || ''; i.placeholder = 'Demlik'; i.setAttribute('aria-label', c.t('catNew'));
      i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); save(); } else if (e.key === 'Escape') { e.preventDefault(); show(); } });   // oyun kisayollari yaziya karismasin
      box.textContent = '';
      box.append(el('small', '', c.t('catNew')), c.row('dk-isimyaz', i, c.btn('oy-go', c.t('catSave'), save, 'kediadkaydet')));
      i.focus(); i.select();
    };
    show();
    return box;
  }
  // c: {purse, page, wish (alinmak uzere dokunulan), want(urun), go(bolum), set(yeni cuzdan, olay), t, en, num, btn, row, make}
  function draw(c) {
    forget();
    const w = c.purse, n = S.count(w), out = c.row('oy-basarim dk');
    out.append(el('p', 'oy-caynot', c.t('shopNote')));
    out.append(c.row('dk-bolum', ...Object.keys(S.BOLUM).map((b) => { const x = c.btn(b === c.page ? 'on' : '', c.t('shop_' + b), () => c.go(b), 'b' + b); x.setAttribute('aria-pressed', b === c.page); return x; })));
    if (c.page === 'kedi' && root.ACKEDI) out.append(c.row('dk-kedi', root.ACKEDI.make(104), catText(c)));
    if (S.IKRAM_YER[c.page]) out.append(c.row('dk-ikram', ...S.IKRAM_YER[c.page].map((k) => {
      const x = c.btn('', undefined, () => { const y = S.treat(c.purse, k); c.set(y, y ? 'ikram_' + k : 'yetmez'); }, 'ikram' + k);
      x.append(k === 'cay' ? glass(S.worn(w, 'bardak')) : D.art('oy-cay', '0 0 24 24', FOOD[k]), c.row('', el('b', '', c.t('treat_' + k)), el('small', '', `${c.num(w.ikram[k] || 0)} ${c.t('treated')}`)), price(S.IKRAM[k], w.tea < S.IKRAM[k]));
      return x;
    })));
    for (const slot of S.BOLUM[c.page]) {
      const on = S.worn(w, slot);
      out.append(c.row('oy-bbas', el('h3', '', c.t('raf_' + slot))));
      out.append(c.row('dk-raf', ...S.list(slot).map((x) => {
        const have = S.owns(w, slot, x.id), here = on === x.id, name = x.name[c.en ? 1 : 0];
        const key = slot + '_' + x.id, asks = c.wish === key;
        const b = c.btn(`dk-urun k${S.tier(x)}` + (asks ? ' soruyor' : '') + (here ? ' on' : have ? ' var' : x.lock ? ' kilitli' : ''), undefined, () => {
          if (here) return;
          if (!have && x.lock) return c.set(null, 'kilitli');
          if (!have && !asks && w.tea >= x.price) return c.want(key);   // ilk dokunus sorar, ikincisi alir
          const y = have ? S.use(c.purse, slot, x.id) : S.buy(c.purse, slot, x.id);
          c.set(y, !y ? 'yetmez' : have ? '' : c.page === 'coliez' ? 'giydi' : c.page === 'kedi' ? 'kedi' : 'aldin', y && (slot === 'ses' || slot === 'kutlama') ? slot : '');
        }, key);
        const foot = here || have ? el('span', 'dk-durum', c.t(here ? 'inUse' : 'useIt')) : x.lock ? need(x, c) : asks ? el('span', 'dk-durum', `${c.t('buyIt')} (${c.t('remain')}: ${c.num(w.tea - x.price)})`) : price(x.price, w.tea < x.price);
        b.append(...tag(x, c), sample(slot, x.id, c), el('b', '', name), foot);
        b.setAttribute('aria-label', `${name}, ${here || have ? c.t(here ? 'inUse' : 'useIt') : x.lock ? foot.textContent : `${c.num(x.price)} ${c.t('tea')}${asks ? ', ' + c.t('buyIt') : ''}`}`);
        if (here) b.setAttribute('aria-pressed', 'true');
        return b;
      })));
    }
    out.append(el('p', 'dk-toplam', `${c.t('collection')}: ${n.n} / ${n.all}`));
    return out;
    function price(v, dear) { const p = el('span', 'dk-fiyat' + (dear ? ' pahali' : '')); p.append(glass(S.worn(w, 'bardak')), el('span', '', c.num(v))); return p; }
  }
  root.ACOVITRIN = { draw, dress, skins, title, titleEl, framed, card, pace, still, frame: C.wrap, levels, meter, celebrate };
})(typeof window !== 'undefined' ? window : globalThis);
