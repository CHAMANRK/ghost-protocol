/* Ghost Protocol - world data (devices, files). Sab kuch fake hai. */
(function (root) {
  'use strict';

  const DEVICES = {
    '192.168.1.2': {
      id: 'laptop', naam: 'Tera Laptop', zone: 'Ghar', fw: 0, own: true,
      files: {
        'mission.txt': (s) => [
          '=== MISSION 1: KAALA BHAI ===',
          'Shehar ka ek anjaan hacker bank pe hamla karne wala hai.',
          '1) Bank-server hack karke logs pe nazar rakh',
          '2) Hacker ka trail pakad (IP milega)',
          '3) Uska asli naam nikaal aur saboot download kar',
          '4) Phir chala: arrest kaala',
          '',
          'Status: ' + (s.mission === 'done' ? 'COMPLETE' : s.flags.attack ? 'HACKER ACTIVE - bank hit ho chuka, pakad usse!' : 'Abhi shaant hai... nazar rakh.'),
        ].join('\n'),
      },
    },
    '192.168.1.1': {
      id: 'router', naam: 'Ghar ka Router', zone: 'Ghar', fw: 1, pass: 'admin',
      files: {
        'router.cfg': 'SSID=GharWifi\nSECURITY=WPA2\nREMOTE_ADMIN=ON   (galti! isi se tu andar aaya)',
        'wifi_users.txt': 'Tera phone\nTera laptop\nSmart light\nPadosi ka phone (wo bina poochhe judta hai)',
      },
    },
    '192.168.1.10': {
      id: 'smart-light', naam: 'Smart Light', zone: 'Ghar', fw: 1, pass: 'light123',
      files: {},
      actions: {
        toggle: (s) => {
          s.light = !s.light;
          return 'Ghar ki light ' + (s.light ? 'ON' : 'OFF') + ' ho gayi. Ek command, pura control.';
        },
      },
    },
    '10.10.0.5': {
      id: 'police-db', naam: 'Police Station Database', zone: 'Police', fw: 2, pass: 'police@2024',
      files: {
        'wanted_list.txt': (s) => [
          '=== WANTED LIST (Cyber Cell) ===',
          '#014  "Kaala Bhai"  alias K4L4  -- bank fraud, ransomware',
          '      Last seen: darknet relay (10.66.x.x range)',
          '      Asli naam / ghar: UNKNOWN',
          '#022  "Mirchi"  -- sim swap fraud (inactive)',
          s.flags.attack ? '\n!! ALERT: Bank hit ho chuka hai. Suspect: K4L4. Cyber cell ke paas koi saboot nahi.' : '',
        ].join('\n'),
        'criminals.db': [
          'ID    NAAM          SPECIALITY',
          '014   Kaala Bhai    Bank vault sessions, VPN chain (3 hops)',
          '022   Mirchi        SIM swap, OTP chori',
          '031   Pappu Phisher Fake SMS links',
          '',
          'Note: Kaala ka asli naam police ke paas nahi. Uske node se hi milega.',
        ].join('\n'),
        'cctv_log.txt': [
          '[21:02] Chai tapri ke bahar: 2 log, kuch khaas nahi',
          '[22:47] Purani Basti gali: ek banda laptop leke ghoom raha',
          '[23:15] Bank ATM: normal activity',
        ].join('\n'),
      },
    },
    '10.20.0.9': {
      id: 'bank-server', naam: 'Shehar Bank Server', zone: 'Bank', fw: 3, pass: 'B@nk#786',
      files: {
        'accounts.db': [
          'ACC-4471  Sharma Ji       Rs   84,200',
          'ACC-9020  Verma Stores    Rs 1,12,000',
          'VAULT-02  Bank Reserve     Rs 9,20,00,000',
        ].join('\n'),
        'transactions.log': (s) => {
          const base = [
            '[02:14:07] TRANSFER  ACC-4471 -> ACC-9020   Rs 12,000      OK',
            '[02:20:41] TRANSFER  ACC-9020 -> ACC-4471   Rs 3,500       OK',
          ];
          if (s.flags.attack) {
            base.push(
              '[02:31:55] !! ANOMALY  admin session from relay 10.66.6.6  (VPN chain: 3 hops)',
              '[02:31:58] TRANSFER  VAULT-02 -> MULE-7781  Rs 48,00,000  FLAGGED',
              '[02:32:10] SESSION CLOSED by remote'
            );
          }
          return base.join('\n');
        },
      },
    },
    '10.66.6.6': {
      id: 'darknet-node', naam: 'Kaala ka Darknet Node', zone: 'Darknet', fw: 4, pass: 'k4l4_h3r3', hidden: true,
      files: {
        'identity.txt': [
          '== K4L4 PROFILE ==',
          'Asli naam : Kamal "Kaala" Rathore',
          'Ghar      : Gali no. 9, Purani Basti',
          'Crew      : akela',
          'Plan      : bank vault -> mule account -> crypto mixer',
        ].join('\n'),
        'route.log': [
          '[hop1] 10.66.6.6 -> relay-B',
          '[hop2] relay-B -> relay-C',
          '[hop3] relay-C -> 10.20.0.9 (bank-server)',
          'MULE-7781 me paisa aaya. Next: mixer.',
        ].join('\n'),
      },
    },
  };

  root.GP_WORLD = { DEVICES: DEVICES };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.GP_WORLD;
})(typeof window !== 'undefined' ? window : globalThis);
