import { SchemeDetail } from '@medifind/shared';
import { AppError } from '../../middleware/errorHandler.js';

export class SchemesService {
  private mvpSchemes: SchemeDetail[] = [
    {
      id: 1,
      code: 'PMBJP',
      level: 'CENTRAL',
      state: null,
      title: {
        en: 'Pradhan Mantri Bhartiya Janaushadhi Pariyojana',
        hi: 'प्रधानमंत्री भारतीय जनऔषधि परियोजना',
      },
      summary: {
        en: 'Dedicated scheme to provide quality generic medicines at affordable prices through Jan Aushadhi Kendras.',
        hi: 'जनऔषधि केंद्रों के माध्यम से सस्ती कीमतों पर गुणवत्तापूर्ण जेनेरिक दवाएं प्रदान करने की समर्पित योजना।',
      },
      benefits: {
        en: 'Up to 50-90% savings compared to branded medicines.',
        hi: 'ब्रांडेड दवाओं की तुलना में 50-90% तक की बचत।',
      },
      steps: {
        en: 'Visit any nearest PMBJP Kendra with your prescription.',
        hi: 'अपने पर्चे के साथ किसी भी नजदीकी पीएमबीजेपी केंद्र पर जाएं।',
      },
      officialUrl: 'https://janaushadhi.gov.in/',
      lastVerifiedAt: '2026-01-01',
      eligibilityItems: [
        {
          id: 1,
          text: {
            en: 'Open to all Indian citizens without income restrictions',
            hi: 'बिना किसी आय सीमा के सभी भारतीय नागरिकों के लिए खुली है',
          },
          isChecklistOnly: true,
        },
      ],
      documents: [
        {
          id: 1,
          name: {
            en: 'Valid doctor prescription',
            hi: 'वैध डॉक्टर का पर्चा',
          },
          mandatory: true,
        },
      ],
    },
    {
      id: 2,
      code: 'PMJAY',
      level: 'CENTRAL',
      state: null,
      title: {
        en: 'Ayushman Bharat PM-JAY',
        hi: 'आयुष्मान भारत प्रधानमंत्री जन आरोग्य योजना',
      },
      summary: {
        en: 'World largest health assurance scheme providing health cover of ₹5 lakh per family per year.',
        hi: 'प्रति वर्ष प्रति परिवार ₹5 लाख का स्वास्थ्य कवर प्रदान करने वाली दुनिया की सबसे बड़ी स्वास्थ्य आश्वासन योजना।',
      },
      benefits: {
        en: 'Cashless access to secondary and tertiary healthcare services.',
        hi: 'माध्यमिक और तृतीयक स्वास्थ्य सेवाओं तक कैशलेस पहुंच।',
      },
      steps: {
        en: 'Check eligibility using ration card or Aadhaar on the official portal.',
        hi: 'आधिकारिक पोर्टल पर राशन कार्ड या आधार का उपयोग करके पात्रता की जांच करें।',
      },
      officialUrl: 'https://pmjay.gov.in/',
      lastVerifiedAt: '2026-01-01',
      eligibilityItems: [
        {
          id: 2,
          text: {
            en: 'Families listed in SECC 2011 database or active state food security lists',
            hi: 'SECC 2011 डेटाबेस या सक्रिय राज्य खाद्य सुरक्षा सूचियों में सूचीबद्ध परिवार',
          },
          isChecklistOnly: true,
        },
      ],
      documents: [
        {
          id: 2,
          name: {
            en: 'Aadhaar Card or Ration Card',
            hi: 'आधार कार्ड या राशन कार्ड',
          },
          mandatory: true,
        },
      ],
    },
  ];

  async listSchemes(state?: string): Promise<SchemeDetail[]> {
    if (state) {
      return this.mvpSchemes.filter(
        (s) => !s.state || s.state.toLowerCase() === state.toLowerCase()
      );
    }
    return this.mvpSchemes;
  }

  async getSchemeByCode(code: string): Promise<SchemeDetail> {
    const scheme = this.mvpSchemes.find(
      (s) => s.code.toLowerCase() === code.toLowerCase()
    );
    if (!scheme) {
      throw new AppError('Scheme not found', 404);
    }
    return scheme;
  }
}

export const schemesService = new SchemesService();
