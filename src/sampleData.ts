import { ProjectItem } from './types';

export const SAMPLE_PROJECTS: Omit<ProjectItem, 'id'>[] = [
  {
    sellerId: 'demo-seller-1',
    sellerName: 'Hamza Tariq',
    sellerPhotoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    university: 'UET Lahore',
    sellerWhatsapp: '03012345678',
    whatsappNumber: '03012345678',
    sellerContact: '03012345678',
    sellerEmail: '',
    title: '4-Bit Arithmetic Logic Unit (ALU) with 74LS181 IC',
    description: 'Fully tested breadboard implementation of a 4-bit ALU performing 16 arithmetic operations (addition, subtraction with borrow) and 16 logic operations (AND, NAND, OR, XOR, NOT). Includes carry lookahead generation, manual DIP switch operand input (A0-A3, B0-B3), and 4 output logic LEDs with status flags.',
    price: 3500,
    isNegotiable: true,
    components: ['74LS181 (4-Bit ALU)', '74LS04 (NOT/Inverter)', '74LS08 (AND)', '8-Pin DIP Switch', '10-Segment LED Bar Graph', 'Solderless Breadboard', 'Jumper Wires (M-M)'],
    images: [
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1000&q=80'
    ],
    imageURLs: [
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1000&q=80'
    ],
    status: 'active',
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    sellerId: 'demo-seller-2',
    sellerName: 'Aisha Rahman',
    sellerPhotoURL: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
    university: 'FAST NUCES',
    sellerWhatsapp: '03339876543',
    whatsappNumber: '03339876543',
    sellerContact: '03339876543',
    sellerEmail: '',
    title: 'Digital Stop Watch with 7-Segment Displays & 555 Timer',
    description: '0-99 second stopwatch with Start/Stop and Reset buttons. Utilizes a NE555 timer in astable multivibrator mode generating calibrated 1Hz clock pulses, feeding dual 74LS90 decade counters and 74LS47 BCD to 7-segment display drivers. Built and soldered onto a clean perfboard, complete with 9V battery snap.',
    price: 2800,
    isNegotiable: false,
    components: ['NE555 Timer IC', '74LS90 (Decade Counter)', '74LS47 (BCD to 7-Segment)', 'Common Anode 7-Segment', 'Push Buttons (Tactile)', '220Ω Resistors', '100nF Capacitors'],
    images: [
      'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1555680202-c86f0e12f086?auto=format&fit=crop&w=1000&q=80'
    ],
    imageURLs: [
      'https://images.unsplash.com/photo-1581092335397-9583fe92d232?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1555680202-c86f0e12f086?auto=format&fit=crop&w=1000&q=80'
    ],
    status: 'active',
    createdAt: Date.now() - 86400000 * 3,
  },
  {
    sellerId: 'demo-seller-3',
    sellerName: 'Marcus Vance',
    sellerPhotoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    university: 'NUST',
    sellerWhatsapp: '03214455667',
    whatsappNumber: '03214455667',
    sellerContact: '03214455667',
    sellerEmail: '',
    title: '4-Way Traffic Light Controller with Moore State Machine',
    description: 'Hardware controller mimicking standard 4-way intersection traffic lights (Red, Yellow, Green for North-South and East-West). Implemented using 74LS74 dual D Flip-Flops for state registers and 74LS08/74LS32 combinational logic for next-state decoders. Includes pedestrian crossing interrupt switch and emergency vehicle priority override.',
    price: 2200,
    isNegotiable: true,
    components: ['74LS74 (Dual D Flip-Flop)', '74LS08 (AND)', '74LS32 (OR)', '74LS04 (NOT/Inverter)', 'Red/Yellow/Green LEDs', '10kΩ Resistors', '5V DC Power Supply Module'],
    images: [
      'https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=1000&q=80'
    ],
    imageURLs: [
      'https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=1000&q=80'
    ],
    status: 'active',
    createdAt: Date.now() - 86400000 * 4,
  },
  {
    sellerId: 'demo-seller-4',
    sellerName: 'Bilal Ahmed',
    sellerPhotoURL: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80',
    university: 'COMSATS',
    sellerWhatsapp: '03453456789',
    whatsappNumber: '03453456789',
    sellerContact: '03453456789',
    sellerEmail: '',
    title: '4x4 Matrix Keypad Binary Decoder & Lock Circuit',
    description: 'Complete digital security keycode lock system. Encodes keypad presses into 4-bit BCD using 74LS148 priority encoder, validates against a preset 4-digit master code using 74LS85 4-bit magnitude comparators and flip-flop shift registers. Triggers a relay output upon successful code entry.',
    price: 4200,
    isNegotiable: false,
    components: ['74LS148 (8-to-3 Priority Encoder)', '74LS85 (4-Bit Magnitude Comparator)', '74LS74 (Dual D Flip-Flop)', '4x4 Matrix Keypad', '5V Relay Module', 'Piezo Buzzer'],
    images: [
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1000&q=80'
    ],
    imageURLs: [
      'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1000&q=80'
    ],
    status: 'sold',
    createdAt: Date.now() - 86400000 * 6,
  }
];
